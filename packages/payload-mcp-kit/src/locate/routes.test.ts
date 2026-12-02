import { describe, expect, it } from 'vitest'

import { matchRoutes, pathOf } from './routes'

const routes = {
  collections: { posts: '/blog/:slug', pages: '/:slug' },
  globals: { home: '/', site: '/', 'trainings-page': '/treningy', pricing: '/treningy/' },
}

describe('pathOf', () => {
  it('adresa aj cesta, bez lomky, query a hashu', () => {
    expect(pathOf('https://example.com/treningy/?x=1#cennik')).toBe('/treningy')
    expect(pathOf('/blog/novy-clanok')).toBe('/blog/novy-clanok')
    expect(pathOf('https://example.com')).toBe('/')
    expect(pathOf('/le%C5%A1')).toBe('/leš')
  })
})

describe('matchRoutes', () => {
  it('/treningy → viac globalov (a vzor stránky)', () => {
    expect(matchRoutes(routes, 'https://example.com/treningy')).toEqual([
      { kind: 'global', slug: 'trainings-page' },
      { kind: 'global', slug: 'pricing' },
      { kind: 'collection', slug: 'pages', field: 'slug', value: 'treningy' },
    ])
  })

  it('úvod a článok', () => {
    expect(matchRoutes(routes, '/')).toEqual([
      { kind: 'global', slug: 'home' },
      { kind: 'global', slug: 'site' },
    ])
    expect(matchRoutes(routes, '/blog/zapasovy-vecer')).toEqual([
      { kind: 'collection', slug: 'posts', field: 'slug', value: 'zapasovy-vecer' },
    ])
  })

  it('neznáma adresa', () => {
    expect(matchRoutes(routes, '/a/b/c')).toEqual([])
    expect(matchRoutes({}, '/')).toEqual([])
  })
})

describe('pathOf s neplatným %', () => {
  it('nevyhodí chybu', () => {
    expect(pathOf('/zlava-50%')).toBe('/zlava-50%')
  })
})
