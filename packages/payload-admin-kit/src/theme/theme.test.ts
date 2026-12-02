import type { Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { normalizeDomain } from '../brand'
import { adminKit } from '../index'
import { themeCss, TITLE_FONTS } from './css'

const brand = { name: 'Testovací web' }
const run = (config: Config, options: Parameters<typeof adminKit>[0]) =>
  adminKit(options)(config) as Config

const themeProvider = (config: Config) =>
  config.admin?.components?.providers?.find(
    (p) => typeof p === 'object' && p.path === '@gym-cms/admin-kit/rsc#ThemeStyle',
  )

describe('themeCss', () => {
  it('predvolene akcent #2F5BEA a nadpisy Inter', () => {
    expect(themeCss({})).toBe(':root:root{--accent:#2F5BEA;--font-title:var(--font-ui)}')
  })

  it('prenesie akcent a písmo nadpisov', () => {
    expect(themeCss({ accent: '#c8102e', titleFont: 'newsreader' })).toBe(
      `:root:root{--accent:#c8102e;--font-title:${TITLE_FONTS.newsreader}}`,
    )
    expect(themeCss({ accent: '#0F7', titleFont: 'space-grotesk' })).toContain(
      "--font-title:var(--font-space-grotesk, 'Space Grotesk'), var(--font-ui)",
    )
  })

  it.each(['red', '#12345', '#2F5BEA;}body{display:none', 'rgb(0,0,0)', ''])(
    'odmietne akcent „%s“',
    (accent) => {
      expect(() => themeCss({ accent })).toThrow(/accent musí byť hex/)
    },
  )

  it('odmietne neznáme písmo nadpisov', () => {
    expect(() => themeCss({ titleFont: 'comic-sans' as never })).toThrow(/titleFont/)
  })
})

describe('adminKit — akcent a písmo nadpisov', () => {
  it('bez accent a titleFont nepridá provider (platia defaulty z tokens.css)', () => {
    const out = run({ secret: 'x' } as Config, { brand })
    expect(themeProvider(out)).toBeUndefined()
  })

  it('pridá provider ThemeStyle ako prvý, pred providery projektu', () => {
    const own = { path: '/components/Own#Own' }
    const out = run({ secret: 'x', admin: { components: { providers: [own] } } } as Config, {
      brand,
      accent: '#0F7B5F',
      titleFont: 'space-grotesk',
    })
    const providers = out.admin?.components?.providers ?? []
    expect(providers[0]).toEqual({
      path: '@gym-cms/admin-kit/rsc#ThemeStyle',
      serverProps: { css: themeCss({ accent: '#0F7B5F', titleFont: 'space-grotesk' }) },
    })
    expect(providers).toContain(own)
  })

  it('neplatný akcent zastaví zostavenie configu', () => {
    expect(() => run({ secret: 'x' } as Config, { brand, accent: 'modrá' })).toThrow()
  })
})

describe('brand.domain', () => {
  it.each([
    ['example.com', 'example.com'],
    ['https://example.com/', 'example.com'],
    ['  http://www.example.com//  ', 'www.example.com'],
  ])('normalizeDomain(%s) = %s', (input, expected) => {
    expect(normalizeDomain(input)).toBe(expected)
  })

  it('doména ide do props grafiky a navigácie bez protokolu', () => {
    const out = run({ secret: 'x' } as Config, {
      brand: { ...brand, domain: 'https://example.com/' },
    })
    const logo = out.admin?.components?.graphics?.Logo
    expect(typeof logo === 'object' && logo?.serverProps).toMatchObject({
      brand: { name: 'Testovací web', domain: 'example.com' },
    })
  })

  it('bez domény ostane brand nezmenený', () => {
    const out = run({ secret: 'x' } as Config, { brand })
    const logo = out.admin?.components?.graphics?.Logo
    expect(typeof logo === 'object' && logo?.serverProps).toMatchObject({ brand })
  })
})
