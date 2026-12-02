/**
 * Easingy návrhu. CSS reťazce sú pre CSS/inline štýly, SVG cesty pre GSAP CustomEase.
 * `gg` = mäkký výstup bez bounce (bočné fotky hero, vstupenka, kroky mapky); `map` = kreslenie trasy.
 */
export const EASES = {
  gg: { css: 'cubic-bezier(.2,.7,.2,1)', path: 'M0,0 C0.2,0.7 0.2,1 1,1' },
  map: { css: 'cubic-bezier(.6,0,.2,1)', path: 'M0,0 C0.6,0 0.2,1 1,1' },
} as const

export type EaseName = keyof typeof EASES

type CustomEaseLike = { create: (id: string, data: string) => unknown }

/** Zaregistruje `gg` a `map`, potom ich GSAP pozná podľa mena (`ease: 'gg'`). */
export function registerEases(customEase: CustomEaseLike): void {
  for (const [name, ease] of Object.entries(EASES)) customEase.create(name, ease.path)
}
