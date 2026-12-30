  import { Component, computed, ElementRef, EventEmitter, inject, Input, NgZone, OnDestroy, Output, signal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';

/**
 * Small save button that folds into a paper plane and flies off once the data IS saved, then shows "Saved ✓".
 * Angular port of "Dart — Paper Plane Send Button" by Code and Chill (https://codeandchill.store/components/dart).
 *
 *   <app-paper-save-button #btn label="Save" (pressed)="save(btn)" />
 *   save(btn) { btn.run(this.api.post1(...)).then(() => reload, err => toast) }
 *
 * run() resolves after the animation. A failed request rejects at once and plays nothing.
 */

// The sheet, in button widths: x right, y down, origin at the button's centre
const D = Math.PI / 180;
const h = 134 / 334 / 2;
const RAD = 0.19; // pill ends, same as border-radius in the css (just under h, so the sheet never collapses to a line)
const CREASE_X = 2 * h * Math.tan(13.5 * D);
const TH_MID = 52.95 * D, TH_END = 83.1 * D; // wing fold
const TY_END = 28.1 * D, TX_END = -40 * D, TZ_END = 104.2 * D; // flight attitude
const TURN_DX = -0.1658, TURN_DY = 0.0783, NOSE0 = 28.46 * D;

// Timeline in ms
type Span = readonly [number, number];
const T_FOLD: Span = [0, 100], T_CREASE: Span = [183, 533], T_TURN: Span = [383, 650], T_DRAW: Span = [650, 833];
const T_THROW = 833, T_FADE: Span = [1017, 1100], T_DONE = 1283, T_WORD: Span = [1283, 1383], T_TICK: Span = [1383, 1533];
const T_END = T_TICK[1] + 700; // "Saved" stays readable before the row reloads

const DRAW_X = -0.3545, DRAW_Y = 0.2739 * 2 * h;
const V_X = 7.918, V_Y = -2.954, ACC_Y = -14.064, REL_X = -0.4341, REL_Y = 0.2836 * 2 * h;

function bezier(x1: number, y1: number, x2: number, y2: number) {
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3 - t;
      const d = 3 * (1 - u) ** 2 * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
      if (Math.abs(d) < 1e-6) break;
      u = Math.min(1, Math.max(0, u - x / d));
    }
    return Math.min(1, Math.max(0, 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3));
  };
}
const easeFold = bezier(0, 0.197, 0, 0.582);
const easeCrease = bezier(0, 0.108, 0.369, 1.051);
const easeTurn = bezier(1, 1.059, 0.988, 0.55);
const easeDrawX = bezier(0.725, 0.681, 0.969, 0.997);
const easeDrawY = bezier(0.15, 0.24, 0.603, 0.838);
const easeOut = bezier(0.22, 1, 0.36, 1);
const span = ([a, b]: Span, t: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function rotAxis(p: V, o: V, u: V, ang: number): V {
  const d = sub(p, o), c = Math.cos(ang), s = Math.sin(ang), k = cross(u, d), w = dot(u, d) * (1 - c);
  return [0, 1, 2].map((i) => o[i] + d[i] * c + k[i] * s + u[i] * w) as V;
}
const rotX = ([x, y, z]: V, a: number): V => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const rotY = ([x, y, z]: V, a: number): V => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const rotZ = ([x, y, z]: V, a: number): V => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
const LIGHT = unit([-0.4, -0.62, -0.68]);

/** The paper at time t: where it is, and its four facets (two corner flaps, two wings). */
function paperAt(t: number) {
  const a1 = easeFold(span(T_FOLD, t)) * 90 * D;
  const ins = RAD * (1 - Math.min(1, a1 / (32 * D)));
  const turn = easeTurn(span(T_TURN, t));
  const th = TH_MID * easeCrease(span(T_CREASE, t)) + (TH_END - TH_MID) * turn;
  let x = TURN_DX * turn, y = TURN_DY * turn, nose = NOSE0;
  if (t >= T_THROW) {
    const s = (t - T_THROW) / 1000;
    x = REL_X + V_X * s;
    y = REL_Y + V_Y * s + 0.5 * ACC_Y * s * s;
    nose = Math.atan2(-(V_Y + ACC_Y * s), V_X);
  } else if (t >= T_DRAW[0]) {
    const k = span(T_DRAW, t);
    x = TURN_DX + DRAW_X * easeDrawX(k);
    y = TURN_DY + DRAW_Y * easeDrawY(k);
    nose = NOSE0 + (20.7 * D - NOSE0) * k;
  }
  const N: V = [0, -h + ins, 0];
  const TL: V = [-0.5 + ins, -h + ins, 0], TR: V = [0.5 - ins, -h + ins, 0];
  const BL: V = [-0.5 + ins, h - ins, 0], BR: V = [0.5 - ins, h - ins, 0];
  const CL: V = [CREASE_X, h - ins, 0], CR: V = [-CREASE_X, h - ins, 0];
  const uL = unit(sub(BL, N)), uR = unit(sub(BR, N)), wL = unit(sub(CL, N)), wR = unit(sub(CR, N));
  const attitude = (p: V) => rotZ(rotX(rotY(p, TY_END * turn), TX_END * turn), TZ_END * turn);
  const left = (p: V) => attitude(rotAxis(p, N, wL, -th));
  const right = (p: V) => attitude(rotAxis(p, N, wR, th));
  return {
    x, y, ins, turnBy: nose - NOSE0, flapOpacity: 1 - Math.min(1, th / (20 * D)),
    facets: [
      { flap: true, pts: [N, rotAxis(TL, N, uL, -a1), BL].map(left) },
      { flap: true, pts: [N, BR, rotAxis(TR, N, uR, a1)].map(right) },
      { flap: false, pts: [N, BL, CL].map(left) },
      { flap: false, pts: [N, CR, BR].map(right) },
    ],
  };
}

/** Two speed lines on the plane's arc, a beat behind it. */
function wakePath(t: number, side: 1 | -1) {
  const pts: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const s = (t - T_THROW) / 1000 - 0.0095 * i;
    if (s < 0) break;
    const a = Math.atan2(-(V_Y + ACC_Y * s), V_X);
    const px = REL_X + V_X * s - Math.sin(a) * 0.105 * side - Math.cos(a) * 0.16;
    const py = REL_Y + V_Y * s + 0.5 * ACC_Y * s * s - Math.cos(a) * 0.105 * side + Math.sin(a) * 0.16;
    pts.push(`${px.toFixed(4)} ${py.toFixed(4)}`);
  }
  return pts.length < 3 ? '' : `M${pts.join('L')}`;
}

@Component({
  selector: 'app-paper-save-button',
  standalone: true,
  // link-btn-plain on the button = opt-out of the global "link look" for buttons inside tables (styles.css)
  template: `
    <button type="button" class="paper-btn link-btn-plain" [disabled]="state() !== 'idle'" (click)="pressed.emit()">
      <span class="label">{{ state() === 'busy' ? '...' : label }}</span>
    </button>
    <svg class="air" viewBox="-1.5 -1.9 4.2 2.9" aria-hidden="true" focusable="false">
      <path class="wake" /><path class="wake" />
      <path class="facet" /><path class="facet" /><path class="facet" /><path class="facet" />
    </svg>
    <span class="done" aria-hidden="true">
      <svg class="tick" viewBox="0 0 24 24" focusable="false"><path d="M3.4 12.6 9.4 18.4 20.6 5.8" pathLength="100" /></svg>
      <span class="word">{{ doneLabel }}</span>
    </span>
    <span class="sr" role="status">{{ announce() }}</span>
  `,
  styleUrls: ['./paper-save-button.component.css'],
  host: { '[attr.data-state]': 'state()' },
})
export class PaperSaveButtonComponent implements OnDestroy {
  @Input() label = 'Save';
  @Input() doneLabel = 'Saved';
  @Output() pressed = new EventEmitter<void>();

  readonly state = signal<'idle' | 'busy' | 'folding' | 'done'>('idle');
  readonly announce = computed(() => (this.state() === 'done' ? this.doneLabel : ''));

  private readonly el: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private raf = 0;
  private timer = 0;
  private stop?: () => void;
  private destroyed = false;

  async run<T>(request: Observable<T>): Promise<T> {
    this.state.set('busy');
    try {
      const result = await firstValueFrom(request);
      await this.play();
      return result;
    } finally {
      this.state.set('idle');
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    this.stop?.(); // never leave run() waiting
  }

  private play(): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    return new Promise((resolve) => {
      this.stop = resolve;
      this.zone.runOutsideAngular(() => {
        // A hidden tab gets no animation frames, so the timer (not the last frame) ends the wait
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.timer = window.setTimeout(resolve, still ? 1200 : T_END);
        if (still) {
          this.set('--word', 1);
          this.set('--tick', 1);
          this.state.set('done');
          return;
        }
        // The plane is drawn over the page (position: fixed), so the scrolling table does not cut it off
        const r = this.el.getBoundingClientRect();
        this.el.style.setProperty('--x', `${r.left + r.width / 2}px`);
        this.el.style.setProperty('--y', `${r.top + r.height / 2}px`);
        const start = performance.now();
        const frame = (now: number) => {
          const t = Math.max(0, now - start);
          this.paint(t);
          if (t >= T_DONE && this.state() === 'folding') this.state.set('done');
          if (t < T_TICK[1]) this.raf = requestAnimationFrame(frame);
        };
        this.paint(0);
        this.state.set('folding');
        this.raf = requestAnimationFrame(frame);
      });
    });
  }

  private set(name: string, value: number) {
    this.el.style.setProperty(name, value.toFixed(3));
  }

  private paint(t: number) {
    const paper = paperAt(t);
    const slots = this.el.querySelectorAll<SVGPathElement>('.facet');
    const c = Math.cos(paper.turnBy), s = Math.sin(paper.turnBy);
    const depth = (pts: V[]) => pts[0][2] + pts[1][2] + pts[2][2];
    // Farthest facet first
    [...paper.facets].sort((a, b) => depth(b.pts) - depth(a.pts)).forEach((f, i) => {
      const normal = unit(cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0])));
      const pts = f.pts.map(([x, y]) => `${(x * c + y * s + paper.x).toFixed(4)} ${(-x * s + y * c + paper.y).toFixed(4)}`);
      slots[i].setAttribute('d', `M${pts.join('L')}Z`);
      slots[i].style.setProperty('--l', (0.45 + 0.55 * Math.min(1, Math.abs(dot(normal, LIGHT)))).toFixed(3));
      slots[i].style.strokeWidth = (2 * paper.ins).toFixed(4);
      slots[i].style.opacity = f.flap ? paper.flapOpacity.toFixed(3) : '1';
    });
    this.el.querySelectorAll('.wake').forEach((w, i) => w.setAttribute('d', wakePath(t, i ? -1 : 1)));
    this.set('--air', 1 - span(T_FADE, t));
    this.set('--word', easeOut(span(T_WORD, t)));
    this.set('--tick', easeOut(span(T_TICK, t)));
  }
}
