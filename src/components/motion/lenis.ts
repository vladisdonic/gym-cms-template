import type { LenisOptions } from 'lenis'

/**
 * Lenis podľa plánu 6.1; kotvy rieši provider sám (Next `Link` + offset + focus). Root inštancia
 * (wrapper = window), `raf` poháňa `gsap.ticker`.
 */
export const LENIS_OPTIONS: LenisOptions = {
  autoRaf: false,
  // 0.1 dobiehalo za kolieskom/trackpadom ~0,38 s (namerané ~480 ms pri 600 px, natívne ~100 ms)
  // a scroll pôsobil ťažkopádne; 0.2 = ~0,19 s, stále jemne vyhladené koliesko myši.
  lerp: 0.2,
  smoothWheel: true,
  syncTouch: false, // natívny touch
  gestureOrientation: 'vertical', // horizontálna časová os ostáva natívna
  // Celoobrazovkové menu má vlastný overflow — koliesko v ňom nesmie zastaviť zamknutý Lenis.
  prevent: (node) => node.classList.contains('mm'),
}

/**
 * Za koľko sekúnd Lenis dobehne 90 % vzdialenosti k cieľu scrollu. Lenis tlmí exponenciálne
 * a nezávisle od FPS (`damp(x, y, lerp · 60, dt)`), takže t = ln(10) / (lerp · 60).
 */
export const lenisSettleSeconds = (lerp: number): number => Math.log(10) / (lerp * 60)
