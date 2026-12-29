import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';

/** Wait for the lock animation (0.9s) and a short look at the closed lock before the page moves on. */
export const lockShown = () => new Promise<void>((resolve) => setTimeout(resolve, 1300));

/** Dots around the edge: start point (% of the button) and how far each one flies (px). */
const DOTS = [
  [6, 10, -16, -16], [22, 0, -8, -24], [38, 0, -3, -17], [54, 0, 4, -25], [70, 0, 6, -18], [86, 0, 12, -24], [97, 20, 20, -12],
  [0, 50, -24, 2], [100, 60, 24, 5],
  [5, 85, -18, 14], [20, 100, -8, 22], [36, 100, -4, 17], [52, 100, 2, 24], [68, 100, 5, 17], [84, 100, 11, 23], [96, 85, 17, 15],
].map(([x, y, dx, dy], i) => `left:${x}%;top:${y}%;--dx:${dx}px;--dy:${dy}px;--s:${4 + (i % 3) * 1.5}px`);

/**
 * Freeze button with an open padlock. Set `locked` once the API has confirmed the freeze:
 * the lock rocks shut, dark green spreads from it, the button
 * shakes briefly and dots burst from its edge. The text never changes.
 *
 *   <app-freeze-button label="Freeze Cover B" [locked]="frozen" (pressed)="freeze()" />
 */
@Component({
  selector: 'app-freeze-button',
  standalone: true,
  template: `
    <button type="button" class="freeze-btn" [class.locked]="locked" [class.still]="still" [disabled]="disabled || locked" (click)="pressed.emit()">
      <svg class="lock" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle class="wave" cx="12" cy="14" r="12" />
        <g class="padlock">
          <path class="shackle" pathLength="100" d="M7.5 10V6.5a4.5 4.5 0 0 1 9 0V10" />
          <path d="M5.5 10h13a1.5 1.5 0 0 1 1.5 1.5v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-5A1.5 1.5 0 0 1 5.5 10Z" />
          <circle class="hole" cx="12" cy="14.6" r="1" />
          <path d="M12 15v3" />
        </g>
      </svg>
      {{ label }}
    </button>
    @if (locked && !still) {
      @for (d of dots; track $index) {
        <span class="dot" aria-hidden="true" [style]="d"></span>
      }
    }
  `,
  styleUrls: ['./freeze-button.component.css'],
})
export class FreezeButtonComponent implements OnInit {
  readonly dots = DOTS;
  @Input({ required: true }) label!: string;
  @Input() disabled = false;
  @Input() locked = false;
  @Output() pressed = new EventEmitter<void>();

  still = false; // was already locked when the page opened: no animation

  ngOnInit(): void {
    this.still = this.locked;
  }
}
