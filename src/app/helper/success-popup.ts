import type { AnimationItem } from 'lottie-web';
import Swal from 'sweetalert2';

/**
 * Success message with an animated tick; closes by itself when the animation ends.
 * The promise resolves after it has closed. Pass `block` when a page change follows:
 * the form behind cannot be clicked (saved again) in the meantime.
 * Animation: "Success" by Darius Afchar, LottieFiles (Lottie Simple License).
 */
export async function showSuccess(message: string, block = false): Promise<void> {
  let animation: AnimationItem | undefined;
  await Swal.fire({
    titleText: message, // plain text: API messages are never read as HTML
    html: '<div class="success-animation" aria-hidden="true" style="width:140px;height:140px;margin:0 auto"></div>',
    width: 380,
    customClass: { popup: 'success-popup' }, // transparent, see emis-unified-theme.css
    backdrop: block ? 'transparent' : false, // the page behind is never darkened
    allowOutsideClick: !block,
    allowEscapeKey: !block,
    timer: 4000, // only used when the animation is slow to load
    showConfirmButton: false,
    didOpen: async popup => {
      const container = popup.querySelector<HTMLElement>('.success-animation')!;
      const closeIn = (ms: number) => setTimeout(() => { if (popup.isConnected) Swal.close(); }, ms);
      try {
        const { default: lottie } = await import('lottie-web/build/player/lottie_light');
        if (!container.isConnected) return; // closed while the player was loading
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const item = lottie.loadAnimation({ container, loop: false, autoplay: !still, path: 'assets/animations/success.json' });
        animation = item;
        item.addEventListener('data_failed', () => closeIn(1500));
        item.addEventListener('DOMLoaded', () => {
          if (still) {
            item.goToAndStop(item.totalFrames - 1, true);
            closeIn(1500);
          } else {
            Swal.stopTimer(); // from here the end of the animation closes it
          }
        });
        item.addEventListener('complete', () => closeIn(300));
      } catch {
        container.remove(); // player not available: the message alone is enough
        closeIn(1500);
      }
    },
    didDestroy: () => animation?.destroy(),
  });
}
