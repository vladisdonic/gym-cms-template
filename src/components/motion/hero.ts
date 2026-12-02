/**
 * Hero zoom-out: podmienka pripnutia, výška stage a scrubbed timeline 0–950 px.
 * Pozícia hera a pripnutie podľa návrhu.
 */

type Gsap = typeof import('gsap').gsap

/** Dĺžka pripnutia = dĺžka timeline: 1 jednotka času = 1 px absolútneho scrollu. */
export const HERO_SCROLL = 950
export const HERO_MIN_H = 640
/** Breakpoint návrhu: mobilný clip-path, stage 720 px, bez bočných fotiek. */
export const HERO_PHONE = '(max-width: 760px)'
/** iOS: skrytie URL baru mení výšku o ~50–120 px — menšie zmeny bez zmeny šírky ignorujeme. */
export const HERO_RESIZE_SLACK = 100

export const HERO_CLIP = {
  from: 'inset(0% 0% 0% 0% round 0px)',
  to: 'inset(13% 27% 17% 27% round 3px)',
  phone: 'inset(18% 6% 24% 6% round 3px)',
} as const

/** Podmienka z `componentDidMount` návrhu + reduced motion. */
export function canPinHero({
  V,
  scrollHeight,
  reduce,
}: {
  V: number
  scrollHeight: number
  reduce: boolean
}): boolean {
  return !reduce && V > 0 && V < 1600 && scrollHeight - V > 1200
}

/** Výška pripnutej stage (`--heroH`). */
export const heroHeight = (V: number): number => Math.max(HERO_MIN_H, V)

export type HeroViewport = { w: number; h: number }

/**
 * Viewport, z ktorého sa počíta `--heroH`. Na dotykových zariadeniach sa nová výška prevezme
 * len pri zmene šírky (otočenie) alebo výšky o viac ako {@link HERO_RESIZE_SLACK} — skrytie URL baru
 * na iOS tak neposunie obsah pod hero.
 */
export function nextHeroViewport(
  prev: HeroViewport | null,
  next: HeroViewport,
  touch: boolean,
): HeroViewport {
  if (!prev || !touch) return next
  if (prev.w !== next.w || Math.abs(prev.h - next.h) > HERO_RESIZE_SLACK) return next
  return prev
}

/**
 * Jeden timeline naviazaný na absolútny scroll 0–950 px (návrh `animation-timeline: scroll(root)`).
 * Každý tween zodpovedá jednej CSS animácii z gg.css s `fill: both`: `fromTo` nastaví začiatočný stav
 * hneď (aj pred rozsahom), za rozsahom drží koncový. Volá sa vo vnútri `gsap.context` /
 * `gsap.matchMedia` → revert vráti inline štýly a stage ostane v statickom stave z CSS.
 */
export function buildHeroTimeline(gsap: Gsap, root: HTMLElement, phone: boolean) {
  const q = (sel: string) => root.querySelector<HTMLElement>(sel)
  const media = q('.hero-media')
  const zoom = q('.hero-zoom')
  const scrim = q('.hero-scrim')
  const bgword = q('.hero-bgword')
  const cap = q('.hero-cap')
  const sideL = q('.hero-side.l')
  const sideR = q('.hero-side.r')
  const fade = [q('.hero-copy'), q('.hero-tag')].filter((el): el is HTMLElement => !!el)

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { start: 0, end: HERO_SCROLL, scrub: true, invalidateOnRefresh: true },
  })

  // hClip / hClipM + hZoom: 0 → 520
  if (media) {
    tl.fromTo(
      media,
      { clipPath: HERO_CLIP.from },
      { clipPath: phone ? HERO_CLIP.phone : HERO_CLIP.to, duration: 520 },
      0,
    )
  }
  if (zoom) tl.fromTo(zoom, { scale: 1.14 }, { scale: 1, duration: 520 }, 0)
  // hFade: 0 → 200
  if (fade.length) tl.fromTo(fade, { opacity: 1, y: 0 }, { opacity: 0, y: -48, duration: 200 }, 0)
  // fadeOut: 40 → 360
  if (scrim) tl.fromTo(scrim, { opacity: 1 }, { opacity: 0, duration: 320 }, 40)
  // wordIn: 100 → 520
  if (bgword) {
    tl.fromTo(
      bgword,
      { opacity: 0, letterSpacing: '0.2em' },
      { opacity: 1, letterSpacing: '0.004em', duration: 420 },
      100,
    )
  }

  // sideL / sideR s easingom gg. CSS easing platí na každý interval kľúčových snímok zvlášť:
  // transform má len from/to (jeden interval), opacity `from 0 → 30 % 1` (vlastný kratší tween).
  // Na mobile sú fotky `display: none` — CSS animácia v návrhu na nich nebeží, tu tiež nie.
  const vw = (f: number) => () => f * window.innerWidth
  const sides = phone
    ? []
    : [
        {
          el: sideL,
          at: 200,
          from: { x: vw(-0.6), yPercent: -30, rotation: -18 },
          to: { yPercent: -58, rotation: -4 },
        },
        {
          el: sideR,
          at: 260,
          from: { x: vw(0.6), yPercent: -10, rotation: 16 },
          to: { yPercent: -40, rotation: 3 },
        },
      ]
  for (const { el, at, from, to } of sides) {
    if (!el) continue
    // CSS transform statického stavu (translate(0,-58%) rotate(-4deg)) by GSAP rozložil z matice
    // (posun v px + nepresná rotácia) → všetky zložky nastavíme explicitne.
    gsap.set(el, {
      x: 0,
      y: 0,
      xPercent: 0,
      yPercent: 0,
      rotation: 0,
      skewX: 0,
      skewY: 0,
      scale: 1,
    })
    tl.fromTo(el, from, { ...to, x: 0, ease: 'gg', duration: 360 }, at)
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, ease: 'gg', duration: 360 * 0.3 }, at)
  }

  // fadeIn: 420 → 600
  if (cap) tl.fromTo(cap, { opacity: 0 }, { opacity: 1, duration: 180 }, 420)

  // 600/620 → 950: hotová kompozícia, nič sa nehýbe; timeline má presne 950 jednotiek.
  tl.set({}, {}, HERO_SCROLL)
  return tl
}
