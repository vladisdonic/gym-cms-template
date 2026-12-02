import { readdirSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { anchorField } from '@/blocks/page/shared'
import { glowAt, isReservedSlug, landingPath } from '@/lib/pages'
import { LEGACY_REDIRECTS } from '@/lib/redirects'

/** Landing stránky z blokov: rezervované slugy, cesta, striedanie glow. */

const APP = path.resolve(__dirname, '../../src/app')

/** Prvý segment URL z názvu priečinka/súboru v `src/app` (bez skupín `(…)` a dynamických `[…]`). */
const routeSegments = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const name = decodeURIComponent(entry.name)
    if (entry.isDirectory()) {
      if (name.startsWith('(')) return routeSegments(path.join(dir, entry.name))
      if (name.startsWith('[') || name.startsWith('_')) return []
      return [name]
    }
    // Súbory s vlastnou URL (sitemap.ts → /sitemap.xml, icon.png → /icon.png).
    const base = name.replace(/\.[^.]+$/, '')
    if (['page', 'layout', 'not-found', 'global-not-found', 'custom'].includes(base)) return []
    return [base]
  })

describe('isReservedSlug', () => {
  it.each(['treningy', 'prvy-trening', 'blog', 'admin', 'api', 'next', ' Blog '])(
    '%s je rezervovaný',
    (slug) => expect(isReservedSlug(slug)).toBe(true),
  )

  it('pokrýva každú statickú cestu v src/app', () => {
    const segments = routeSegments(APP)
    expect(segments).toContain('treningy')
    expect(segments.filter((s) => !isReservedSlug(s))).toEqual([])
  })

  it('pokrýva staré URL so 301 presmerovaním (bežia pred routami)', () => {
    const first = LEGACY_REDIRECTS.map((r) => r.source.split('/')[1]).map((s) =>
      s.startsWith(':year') ? '2019' : s,
    )
    expect(first.filter((s) => !isReservedSlug(s))).toEqual([])
    expect(isReservedSlug('kontakt')).toBe(true)
    expect(isReservedSlug('2026')).toBe(true)
  })

  it.each(['letny-kemp', 'nabor-deti', 'seminar-2026'])('%s je voľný', (slug) =>
    expect(isReservedSlug(slug)).toBe(false),
  )
})

describe('landingPath', () => {
  it('je na najvyššej úrovni', () => expect(landingPath('letny-kemp')).toBe('/letny-kemp'))
})

describe('glowAt', () => {
  it('strieda vpravo a vľavo od prvého bloku', () => {
    expect([0, 1, 2, 3].map(glowAt)).toEqual(['r', 'l', 'r', 'l'])
  })
})

describe('kotva bloku (anchorField)', () => {
  const validate = anchorField().validate as unknown as (
    value: string | null | undefined,
    args: { data: unknown },
  ) => true | string
  const page = (...anchors: string[]) => ({
    data: { layout: anchors.map((anchor) => ({ anchor })) },
  })

  it('prázdna alebo jedinečná kotva je v poriadku', () => {
    expect(validate(undefined, page())).toBe(true)
    expect(validate('prihlaska', page('prihlaska', 'program'))).toBe(true)
  })

  it.each(['Prihláška', 'a b', '-a'])('zlý formát „%s“', (value) =>
    expect(validate(value, page(value))).toMatch(/malé písmená/),
  )

  it.each(['obsah', 'h-blok-0'])('kolízia s id webu „%s“', (value) =>
    expect(validate(value, page(value))).toMatch(/používa web/),
  )

  it('rovnaká kotva v dvoch blokoch', () =>
    expect(validate('prihlaska', page('prihlaska', 'prihlaska'))).toMatch(/iný blok/))
})
