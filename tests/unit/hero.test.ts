import { describe, expect, it } from 'vitest'

import {
  canPinHero,
  HERO_CLIP,
  HERO_SCROLL,
  heroHeight,
  nextHeroViewport,
} from '@/components/motion/hero'

// podmienka pripnutia, výška stage a R10. Hodnoty timeline overuje e2e.

describe('canPinHero — componentDidMount prototypu', () => {
  const base = { V: 900, scrollHeight: 12000, reduce: false }

  it('dlhá stránka v bežnom viewporte sa pripne', () => {
    expect(canPinHero(base)).toBe(true)
  })

  it('reduced motion nikdy nepripína', () => {
    expect(canPinHero({ ...base, reduce: true })).toBe(false)
  })

  it('V musí byť v (0, 1600)', () => {
    expect(canPinHero({ ...base, V: 0 })).toBe(false)
    expect(canPinHero({ ...base, V: 1599 })).toBe(true)
    expect(canPinHero({ ...base, V: 1600 })).toBe(false)
  })

  it('nescrollovateľná / krátka stránka: scrollHeight − V musí byť > 1200', () => {
    expect(canPinHero({ ...base, scrollHeight: 900 })).toBe(false)
    expect(canPinHero({ ...base, scrollHeight: 2100 })).toBe(false)
    expect(canPinHero({ ...base, scrollHeight: 2101 })).toBe(true)
  })
})

describe('heroHeight', () => {
  it('max(640, V)', () => {
    expect(heroHeight(500)).toBe(640)
    expect(heroHeight(640)).toBe(640)
    expect(heroHeight(900)).toBe(900)
  })
})

describe('nextHeroViewport — R10 (iOS URL bar)', () => {
  const prev = { w: 390, h: 664 }

  it('prvé meranie sa prevezme vždy', () => {
    expect(nextHeroViewport(null, prev, true)).toEqual(prev)
  })

  it('dotyk: zmena výšky ≤ 100 px pri rovnakej šírke sa ignoruje', () => {
    expect(nextHeroViewport(prev, { w: 390, h: 744 }, true)).toBe(prev)
    expect(nextHeroViewport(prev, { w: 390, h: 764 }, true)).toBe(prev)
    expect(nextHeroViewport(prev, { w: 390, h: 564 }, true)).toBe(prev)
  })

  it('dotyk: zmena výšky > 100 px alebo zmena šírky sa prevezme', () => {
    expect(nextHeroViewport(prev, { w: 390, h: 765 }, true)).toEqual({ w: 390, h: 765 })
    expect(nextHeroViewport(prev, { w: 844, h: 300 }, true)).toEqual({ w: 844, h: 300 })
    expect(nextHeroViewport(prev, { w: 391, h: 700 }, true)).toEqual({ w: 391, h: 700 })
  })

  it('bez dotyku (desktop) sa prevezme každá zmena', () => {
    expect(nextHeroViewport(prev, { w: 390, h: 700 }, false)).toEqual({ w: 390, h: 700 })
  })
})

describe('konštanty 6.4', () => {
  it('timeline 950 px, clip-path z gg.css (hClip, hClipM)', () => {
    expect(HERO_SCROLL).toBe(950)
    expect(HERO_CLIP).toEqual({
      from: 'inset(0% 0% 0% 0% round 0px)',
      to: 'inset(13% 27% 17% 27% round 3px)',
      phone: 'inset(18% 6% 24% 6% round 3px)',
    })
  })
})
