import { describe, expect, it } from 'vitest'

import { pageHref, resolveHref } from '@/lib/links'

/** `resolveHref`: Nastavenia webu > Stránka > URL; prázdne alebo nedostupné → null. */

const site = {
  links: { kempy: 'https://kempy.example', dane: '  ' },
  social: { facebook: 'https://facebook.com/gymstarter', instagram: null },
}
const published = { slug: 'letny-kemp', _status: 'published' as const }

describe('resolveHref', () => {
  it('berie URL', () => expect(resolveHref({ href: ' /treningy ' }, site)).toBe('/treningy'))

  it('prázdna URL → null', () => expect(resolveHref({ href: '  ' }, site)).toBeNull())

  it('Stránka má prednosť pred URL', () =>
    expect(resolveHref({ href: '/blog', page: published }, site)).toBe('/letny-kemp'))

  it('Nastavenia webu majú prednosť pred Stránkou', () =>
    expect(resolveHref({ siteLink: 'kempy', page: published }, site)).toBe('https://kempy.example'))

  it('prázdne pole v Nastaveniach webu → null aj s vyplnenou URL', () =>
    expect(resolveHref({ siteLink: 'dane', href: '/blog' }, site)).toBeNull())

  it('koncept stránky → null (nie záložná URL)', () =>
    expect(
      resolveHref({ href: '/blog', page: { slug: 'letny-kemp', _status: 'draft' } }, site),
    ).toBeNull())

  it('stránka bez populate (len id) → null', () =>
    expect(resolveHref({ page: 7 }, site)).toBeNull())

  it('bez stránky ostáva URL', () => expect(resolveHref({ href: '/', page: null }, site)).toBe('/'))
})

describe('pageHref', () => {
  it('publikovaná stránka → cesta, koncept alebo bez slugu → null', () => {
    expect(pageHref(published)).toBe('/letny-kemp')
    expect(pageHref({ slug: 'x', _status: 'draft' })).toBeNull()
    expect(pageHref({ slug: '' })).toBeNull()
    expect(pageHref(null)).toBeNull()
  })
})
