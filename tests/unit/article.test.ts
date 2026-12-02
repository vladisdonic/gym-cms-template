import { afterEach, describe, expect, it, vi } from 'vitest'

import { globals } from '@/globals'
import { articleDates, articleUrl, facebookShareUrl } from '@/lib/article'
import {
  cleanSlug,
  exitPreviewHref,
  livePreviewPath,
  pagePreviewPath,
  pagePreviewTarget,
  PREVIEW_PAGES,
  previewPath,
  previewSlugParam,
  previewTarget,
  previewUrl,
  siteUrl,
} from '@/lib/preview'

afterEach(() => vi.unstubAllEnvs())

describe('článok — adresy a zdieľanie', () => {
  it('absolútna adresa z NEXT_PUBLIC_SITE_URL bez dvojitej lomky', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com/')
    expect(siteUrl()).toBe('https://example.com')
    expect(articleUrl('zapasovy-vecer-od-satne-az-po-ring')).toBe(
      'https://example.com/blog/zapasovy-vecer-od-satne-az-po-ring',
    )
  })

  it('bez env premennej lokálny fallback', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    vi.stubEnv('VERCEL_ENV', '')
    vi.stubEnv('VERCEL_URL', '')
    vi.stubEnv('VERCEL_BRANCH_URL', '')
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', '')
    expect(siteUrl()).toBe('http://localhost:3000')
  })

  it('na Verceli bez NEXT_PUBLIC_SITE_URL: produkčná doména projektu, v preview URL branche', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    vi.stubEnv('VERCEL_URL', 'gym-starter-web-abc123.vercel.app')
    vi.stubEnv('VERCEL_BRANCH_URL', 'gym-starter-web-git-feat-x.vercel.app')
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'gym-starter.vercel.app')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(siteUrl()).toBe('https://gym-starter.vercel.app')
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(siteUrl()).toBe('https://gym-starter-web-git-feat-x.vercel.app')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com')
    expect(siteUrl()).toBe('https://example.com')
  })

  it('Facebook sharer s URL-enkódovanou adresou', () => {
    expect(facebookShareUrl('https://example.com/blog/a-b?x=1&y=2')).toBe(
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2Fblog%2Fa-b%3Fx%3D1%26y%3D2',
    )
  })
})

describe('článok — dátumy', () => {
  it('„Sobota 03. 10. 2026“ a „03. 10. 2026“ v Europe/Bratislava', () => {
    expect(articleDates({ publishedAt: '2026-10-03T12:00:00.000+02:00' })).toEqual({
      long: 'Sobota 03. 10. 2026',
      short: '03. 10. 2026',
    })
    // polnoc v Bratislave je ešte predchádzajúci deň v UTC
    expect(articleDates({ publishedAt: '2026-10-02T22:30:00.000Z' }).long).toBe(
      'Sobota 03. 10. 2026',
    )
  })

  it('dateLabel z CMS má prednosť pred syntetickým dátumom', () => {
    expect(
      articleDates({ publishedAt: '2026-10-10T12:00:00.000+02:00', dateLabel: ' [dátum] 2026 ' }),
    ).toEqual({ long: '[dátum] 2026', short: '[dátum] 2026' })
    expect(
      articleDates({ publishedAt: '2026-10-10T12:00:00.000+02:00', dateLabel: '  ' }).short,
    ).toBe('10. 10. 2026')
  })
})

describe('náhľad konceptu — overenie cieľa', () => {
  it('platný slug → /blog/<slug>', () => {
    expect(cleanSlug(' zapasovy-vecer-od-satne-az-po-ring ')).toBe(
      'zapasovy-vecer-od-satne-az-po-ring',
    )
    expect(previewTarget('e2e-koncept-123')).toBe('/blog/e2e-koncept-123')
  })

  it.each([
    null,
    undefined,
    '',
    'https://evil.example',
    '//evil.example',
    '/blog/x',
    '../admin',
    'Velke-Pismena',
    'a--b',
    '-a',
    'a b',
    'čučoriedky',
    'a'.repeat(201),
  ])('odmietne „%s“ (žiadny open redirect)', (slug) => {
    expect(previewTarget(slug)).toBeNull()
  })

  it('URL tlačidla „Náhľad“ a odkaz na ukončenie', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://localhost:3062')
    expect(previewUrl('zapasovy-vecer')).toBe(
      'http://localhost:3062/next/preview?slug=zapasovy-vecer',
    )
    expect(previewUrl(undefined)).toBeNull()
    expect(previewUrl(42)).toBeNull()
    expect(previewUrl('zlý slug')).toBeNull()
    expect(exitPreviewHref('zapasovy-vecer')).toBe('/next/exit-preview?slug=zapasovy-vecer')
  })

  it('živý náhľad: relatívna cesta bez domény, nový koncept bez slugu → null', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com')
    expect(previewPath('zapasovy-vecer')).toBe('/next/preview?slug=zapasovy-vecer')
    expect(previewPath(undefined)).toBeNull()
    expect(previewPath('')).toBeNull()
    expect(previewPath('../admin')).toBeNull()
  })
})

describe('živý náhľad stránok (globaly, A4)', () => {
  it('global → stránka webu, na ktorej je', () => {
    expect(pagePreviewTarget('home')).toBe('/')
    expect(pagePreviewTarget('site')).toBe('/')
    expect(pagePreviewTarget('pricing')).toBe('/treningy')
    expect(pagePreviewTarget('first-training')).toBe('/prvy-trening')
    expect(pagePreviewTarget('blog-page')).toBe('/blog')
    expect(pagePreviewPath('trainings-page')).toBe('/next/preview?page=trainings-page')
  })

  it.each([null, undefined, '', '/', 'https://evil.example', 'toString', '__proto__', 'posts'])(
    'odmietne stránku „%s“',
    (page) => {
      expect(pagePreviewTarget(page)).toBeNull()
      expect(pagePreviewPath(page)).toBeNull()
    },
  )

  it('každý global webu má stránku náhľadu', () => {
    expect([...PREVIEW_PAGES].sort()).toEqual(globals.map((g) => g.slug).sort())
  })

  it('URL živého náhľadu: článok podľa slugu, global podľa stránky', () => {
    expect(livePreviewPath({ collection: 'posts', data: { slug: 'zapasovy-vecer' } })).toBe(
      '/next/preview?slug=zapasovy-vecer',
    )
    expect(livePreviewPath({ collection: 'posts', data: {} })).toBeNull()
    expect(livePreviewPath({ global: 'home', data: {} })).toBe('/next/preview?page=home')
    expect(livePreviewPath({ collection: 'media', data: {} })).toBeNull()
  })
})

describe('náhľad landing stránok', () => {
  it('cesta a cieľ podľa overeného slugu', () => {
    expect(previewPath('letny-kemp', 'landing')).toBe('/next/preview?landing=letny-kemp')
    expect(livePreviewPath({ collection: 'pages', data: { slug: 'letny-kemp' } })).toBe(
      '/next/preview?landing=letny-kemp',
    )
    expect(previewTarget('letny-kemp', 'landing')).toBe('/letny-kemp')
    expect(exitPreviewHref('letny-kemp', 'landing')).toBe('/next/exit-preview?landing=letny-kemp')
  })

  it.each([undefined, '', '../admin', 'https://zle.sk', 'A B'])(
    'neplatný slug %j → null',
    (slug) => {
      expect(previewPath(slug, 'landing')).toBeNull()
      expect(previewTarget(slug, 'landing')).toBeNull()
      expect(livePreviewPath({ collection: 'pages', data: { slug } })).toBeNull()
    },
  )

  it.each(['treningy', 'kontakt', '2019'])('rezervovaný slug „%s“ nemá cieľ', (slug) => {
    expect(previewTarget(slug, 'landing')).toBeNull()
    expect(previewPath(slug, 'landing')).toBeNull()
  })

  it('druh podľa query: ?landing= má prednosť, inak ?slug=', () => {
    expect(previewSlugParam(new URLSearchParams('landing=a&slug=b'))).toEqual({
      kind: 'landing',
      slug: 'a',
    })
    expect(previewSlugParam(new URLSearchParams('slug=b'))).toEqual({ kind: 'post', slug: 'b' })
  })

  it('tlačidlo Náhľad má absolútnu URL webu', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com/')
    expect(previewUrl('letny-kemp', 'landing')).toBe(
      'https://example.com/next/preview?landing=letny-kemp',
    )
    expect(previewUrl(null, 'landing')).toBeNull()
  })
})
