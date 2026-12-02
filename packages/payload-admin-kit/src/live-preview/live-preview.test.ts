import type { CollectionConfig, Config, GlobalConfig, PayloadRequest } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import {
  defaultBreakpoints,
  deviceKind,
  deviceSize,
  displayUrl,
  fitDevice,
  livePreview,
} from './config'
import { defaultLivePreviewLabels } from './labels'

const brand = { name: 'Testovací web' }

type UrlFn = (args: {
  collectionConfig?: { slug: string }
  globalConfig?: { slug: string }
  data: Record<string, unknown>
  locale: { code: string; label: string }
  payload: unknown
  req: PayloadRequest
}) => unknown

const callUrl = (url: unknown, args: Partial<Parameters<UrlFn>[0]>) =>
  (url as UrlFn)({
    data: {},
    locale: { code: 'sk', label: '' },
    payload: {},
    req: {} as PayloadRequest,
    ...args,
  })

const frame = {
  Component: {
    path: '@gym-cms/admin-kit/rsc#LivePreviewFrame',
    clientProps: { labels: defaultLivePreviewLabels },
  },
}

describe('livePreview() — admin.livePreview', () => {
  it('breakpointy počítač / tablet / mobil 1440 / 768 / 390', () => {
    const config = livePreview({ url: () => '/' })
    expect(config.breakpoints?.map((bp) => [bp.name, bp.label, bp.width])).toEqual([
      ['desktop', 'Počítač', 1440],
      ['tablet', 'Tablet', 768],
      ['mobile', 'Mobil', 390],
    ])
    expect(config.collections).toEqual([])
    expect(config.globals).toEqual([])
  })

  it('URL funkcia dostane slug kolekcie / globalu a dáta; prázdna adresa → null', () => {
    const config = livePreview({
      collections: ['posts'],
      globals: ['home'],
      url: ({ collection, global, data }) =>
        collection ? (data.slug ? `/blog/${String(data.slug)}` : null) : `/${global}`,
    })
    expect(callUrl(config.url, { collectionConfig: { slug: 'posts' }, data: { slug: 'a' } })).toBe(
      '/blog/a',
    )
    expect(callUrl(config.url, { collectionConfig: { slug: 'posts' } })).toBeNull()
    expect(callUrl(config.url, { globalConfig: { slug: 'home' } })).toBe('/home')
  })

  it('vlastné breakpointy a texty', () => {
    const custom = [{ name: 'wide', label: 'Široký', width: 1920, height: 1080 }]
    expect(livePreview({ url: () => '/', breakpoints: custom }).breakpoints).toEqual(custom)
    expect(defaultBreakpoints({ ...defaultLivePreviewLabels, desktop: 'PC' })[0].label).toBe('PC')
  })
})

describe('adminKit — livePreview (A4)', () => {
  const posts: CollectionConfig = { slug: 'posts', fields: [] }
  const media: CollectionConfig = { slug: 'media', fields: [] }
  const home: GlobalConfig = { slug: 'home', fields: [] }
  const site: GlobalConfig = { slug: 'site', fields: [] }
  const base = { secret: 'x', collections: [posts, media], globals: [home, site] } as Config

  it('bez options config nemení', () => {
    const out = adminKit({ brand })(base) as Config
    expect(out.admin?.livePreview).toBeUndefined()
    expect(out.collections?.[0].admin?.components?.views).toBeUndefined()
  })

  it('zapne náhľad a rám kitu len pre vybrané kolekcie a globaly', () => {
    const out = adminKit({
      brand,
      livePreview: { url: () => '/', collections: ['posts'], globals: ['home'] },
    })(base) as Config

    expect(out.admin?.livePreview).toMatchObject({ collections: ['posts'], globals: ['home'] })
    const [outPosts, outMedia] = out.collections ?? []
    const [outHome, outSite] = out.globals ?? []
    expect(outPosts.admin?.components?.views?.edit?.livePreview).toEqual(frame)
    expect(outHome.admin?.components?.views?.edit?.livePreview).toEqual(frame)
    expect(outMedia.admin?.components?.views).toBeUndefined()
    expect(outSite.admin?.components?.views).toBeUndefined()
  })

  it('vlastný livePreview view projektu a root config projektu majú prednosť', () => {
    const own = { Component: '/components/Own#Own' }
    const out = adminKit({
      brand,
      livePreview: { url: () => '/', collections: ['posts'], labels: { live: 'Naživo' } },
    })({
      ...base,
      admin: { livePreview: { breakpoints: [] } },
      collections: [{ ...posts, admin: { components: { views: { edit: { livePreview: own } } } } }],
    } as Config) as Config

    expect(out.admin?.livePreview?.breakpoints).toEqual([])
    expect(out.admin?.livePreview?.collections).toEqual(['posts'])
    expect(out.collections?.[0].admin?.components?.views?.edit?.livePreview).toBe(own)
  })

  it('texty rámu sa zlúčia s defaultmi', () => {
    const out = adminKit({
      brand,
      livePreview: { url: () => '/', globals: ['home'], labels: { live: 'Naživo' } },
    })(base) as Config
    const view = out.globals?.[0].admin?.components?.views?.edit?.livePreview as typeof frame
    expect(view.Component.clientProps.labels).toEqual({
      ...defaultLivePreviewLabels,
      live: 'Naživo',
    })
  })
})

describe('rám náhľadu — pomocné funkcie', () => {
  it('zariadenie sa zmenší do plochy, nikdy nezväčší; výška vyplní plochu', () => {
    expect(fitDevice({ width: 720, height: 600 }, 1440)).toEqual({
      width: 1440,
      height: 1200,
      scale: 0.5,
    })
    expect(fitDevice({ width: 800, height: 600 }, 390)).toEqual({
      width: 390,
      height: 600,
      scale: 1,
    })
    expect(fitDevice({ width: 0, height: 0 }, 1440).scale).toBe(1)
  })

  it('ikona podľa názvu breakpointu, inak podľa šírky', () => {
    expect(deviceKind({ name: 'tablet', width: 2000 })).toBe('tablet')
    expect(deviceKind({ name: 'wide', width: 1920 })).toBe('desktop')
    expect(deviceKind({ name: 'ipad', width: 820 })).toBe('tablet')
    expect(deviceKind({ name: 'phone', width: 375 })).toBe('mobile')
  })

  it('adresa v lište: doména, cesta a query zvlášť', () => {
    expect(displayUrl('https://example.com/blog/pml?x=1')).toEqual({
      host: 'example.com',
      path: '/blog/pml',
      query: '?x=1',
    })
    expect(displayUrl('/relativna')).toEqual({ host: '', path: '/relativna', query: '' })
    expect(displayUrl(undefined)).toEqual({ host: '', path: '', query: '' })
  })

  it('rozmer vedľa prepínača: počítač s výškou auto', () => {
    expect(deviceSize({ width: 1440, height: 900 }, 'desktop', 'auto')).toBe('1440 × auto')
    expect(deviceSize({ width: 390, height: 844 }, 'mobile', 'auto')).toBe('390 × 844')
  })
})
