import { describe, expect, it } from 'vitest'

import { LENIS_OPTIONS, lenisSettleSeconds } from '@/components/motion/lenis'

describe('Lenis — odozva scrollu', () => {
  it('t90 zodpovedá exponenciálnemu tlmeniu Lenisu (lerp 0.1 ≈ 0,38 s)', () => {
    expect(lenisSettleSeconds(0.1)).toBeCloseTo(0.384, 2)
  })

  it('scroll dobehne 90 % cieľa najneskôr za 0,2 s (svižný, nie ťažkopádny)', () => {
    expect(LENIS_OPTIONS.lerp).toBeDefined()
    expect(lenisSettleSeconds(LENIS_OPTIONS.lerp!)).toBeLessThanOrEqual(0.2)
  })
})
