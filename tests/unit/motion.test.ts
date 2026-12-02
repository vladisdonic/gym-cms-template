import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { describe, expect, it } from 'vitest'

import { EASES, registerEases } from '@/components/motion/eases'
import {
  parseViewPoint,
  VIEW_RANGES,
  viewOffset,
  viewPosition,
  viewScroll,
} from '@/components/motion/viewRange'

// prepočet viewrozsahov a easingy (6.1).

describe('viewRange — tabuľka 6.2', () => {
  const V = 900

  it('entry 0 % = cover 0 % = horná hrana na spodku viewportu', () => {
    expect(viewPosition('entry 0%', 300, V)).toBe('top bottom')
    expect(viewPosition('cover 0%', 300, V)).toBe('top bottom')
  })

  it('entry X % = X · min(h, V) nad spodkom', () => {
    expect(viewOffset('entry 5%', 400, V)).toBeCloseTo(20)
    expect(viewOffset('entry 85%', 400, V)).toBeCloseTo(340)
    expect(viewOffset('entry 70%', 2000, V)).toBeCloseTo(630) // h > V → m = V
    expect(viewPosition('entry 50%', 200, V)).toBe('top bottom-=100')
  })

  it('entry 100 %: h ≤ V → bottom bottom, h > V → top top', () => {
    // bottom bottom ≡ top bottom-=h, top top ≡ top bottom-=V
    expect(viewOffset('entry 100%', 660, V)).toBe(660)
    expect(viewOffset('entry 100%', V, V)).toBe(V)
    expect(viewOffset('entry 100%', 1400, V)).toBe(V)
  })

  it('cover X % = X · (V + h) nad spodkom', () => {
    expect(viewOffset('cover 40%', 173, V)).toBeCloseTo(0.4 * 1073)
    expect(viewOffset('cover 45%', 17, V)).toBeCloseTo(0.45 * 917)
    expect(viewOffset('cover 100%', 300, V)).toBe(1200) // spodok prvku na vrchu viewportu
  })

  it('viewScroll: absolútny scroll = top − V + offset', () => {
    expect(viewScroll('entry 0%', 2000, 400, V)).toBe(1100)
    expect(viewScroll('entry 100%', 2000, 400, V)).toBe(1500)
    expect(viewScroll('cover 40%', 2000, 100, V)).toBeCloseTo(1100 + 400)
  })

  it('rozsahy efektov zodpovedajú gg.css', () => {
    expect(VIEW_RANGES).toEqual({
      develop: ['entry 0%', 'entry 100%'],
      rise: ['entry 5%', 'entry 85%'],
      loop: ['entry 70%', 'cover 40%'],
      tick: ['entry 90%', 'cover 45%'],
    })
  })

  it('každý efekt: start < end pre výšky prvkov webu (≤ 660 px) a viewporty ≥ 664 px', () => {
    // Pre h ≈ V by tick (entry 90 % vs cover 45 %) mal nulovú dĺžku — také prvky web nemá.
    for (const [start, end] of Object.values(VIEW_RANGES)) {
      for (const h of [17, 130, 388, 660]) {
        for (const v of [664, 844, 900, 1200]) {
          expect(viewOffset(start, h, v)).toBeLessThan(viewOffset(end, h, v))
        }
      }
    }
  })

  it('neplatný zápis vyhodí chybu', () => {
    // @ts-expect-error — mimo typu
    expect(() => parseViewPoint('contain 10%')).toThrow()
    // @ts-expect-error — chýba %
    expect(() => parseViewPoint('entry 10')).toThrow()
    expect(parseViewPoint('cover 12.5%')).toEqual({ name: 'cover', fraction: 0.125 })
  })
})

/** Referenčný cubic-bezier (x → y) ako v CSS, numericky. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3
  return (x: number) => {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2
      if (at(x1, x2, mid) < x) lo = mid
      else hi = mid
    }
    return at(y1, y2, (lo + hi) / 2)
  }
}

describe('eases — gg a map', () => {
  gsap.registerPlugin(CustomEase)
  registerEases(CustomEase)

  it('CSS reťazce z prototypu', () => {
    expect(EASES.gg.css).toBe('cubic-bezier(.2,.7,.2,1)')
    expect(EASES.map.css).toBe('cubic-bezier(.6,0,.2,1)')
  })

  it.each([
    ['gg', cubicBezier(0.2, 0.7, 0.2, 1)],
    ['map', cubicBezier(0.6, 0, 0.2, 1)],
  ] as const)('%s v GSAP = cubic-bezier z CSS', (name, ref) => {
    const ease = gsap.parseEase(name)
    for (const x of [0, 0.1, 0.25, 0.3, 0.5, 0.75, 0.9, 1]) {
      expect(ease(x)).toBeCloseTo(ref(x), 2)
    }
  })
})
