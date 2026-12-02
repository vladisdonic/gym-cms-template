import type { Config } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { defaultDashboardLabels } from '../dashboard/labels'
import { revalidateRecentGlobals } from '../dashboard/recentGlobals'
import { adminKit } from '../index'
import { readCount, writeCount } from './counts'
import { defaultNavLabels } from './labels'

const brand = { name: 'Testovací web', icon: { src: '/icon.png' } }

const components = (config: Config | Promise<Config>) => (config as Config).admin?.components ?? {}
const serverProps = (component: unknown) =>
  typeof component === 'object' && component && 'serverProps' in component
    ? (component as { serverProps: unknown }).serverProps
    : undefined

describe('adminKit — Nav a prehľad (A1)', () => {
  it('bez options nastaví Nav aj prehľad so slovenskými defaultmi', () => {
    const out = adminKit({ brand })({ secret: 'x' } as Config)
    const { Nav, views } = components(out)

    expect(Nav).toMatchObject({ path: '@gym-cms/admin-kit/rsc#Nav' })
    expect(serverProps(Nav)).toEqual({ kit: { brand, nav: {}, labels: defaultNavLabels } })
    expect(views?.dashboard?.Component).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#Dashboard',
    })
    expect(serverProps(views?.dashboard?.Component)).toEqual({
      kit: { dashboard: {}, labels: defaultDashboardLabels, icons: {}, search: false },
    })
    expect(defaultNavLabels.home).toBe('Prehľad')
    expect(defaultDashboardLabels.greeting).toBe('Dobrý deň')
  })

  it('options nav a dashboard prejdú do serverProps; texty sa zlúčia s defaultmi', () => {
    const out = adminKit({
      brand,
      nav: {
        icons: { posts: 'doc' },
        footer: ['site'],
        labels: { search: 'Nájsť' },
      },
      dashboard: {
        siteUrl: '/',
        quickActions: [{ label: 'Nový článok', collection: 'posts' }],
        labels: { greeting: 'Ahoj' },
      },
    })({ secret: 'x' } as Config)
    const { Nav, views } = components(out)

    expect(serverProps(Nav)).toEqual({
      kit: {
        brand,
        // adresa webu z dashboard.siteUrl pre „Zobraziť web“
        nav: { icons: { posts: 'doc' }, footer: ['site'], siteUrl: '/' },
        labels: { ...defaultNavLabels, search: 'Nájsť' },
      },
    })
    expect(serverProps(views?.dashboard?.Component)).toEqual({
      kit: {
        dashboard: { siteUrl: '/', quickActions: [{ label: 'Nový článok', collection: 'posts' }] },
        labels: { ...defaultDashboardLabels, greeting: 'Ahoj' },
        icons: { posts: 'doc' },
        search: false,
      },
    })
  })

  it('nav.siteUrl má prednosť pred dashboard.siteUrl, false odkaz vypne; search zapne veľké pole', () => {
    const navOf = (nav: object, dashboard: object = { siteUrl: '/' }) => {
      const out = adminKit({ brand, nav, dashboard })({ secret: 'x' } as Config)
      return serverProps(components(out).Nav) as { kit: { nav: { siteUrl?: string } } }
    }
    expect(navOf({ siteUrl: 'https://web.sk' }).kit.nav.siteUrl).toBe('https://web.sk')
    expect(navOf({ siteUrl: false }).kit.nav).not.toHaveProperty('siteUrl')
    expect(navOf({}, {}).kit.nav).not.toHaveProperty('siteUrl')

    const out = adminKit({ brand, nav: { search: true } })({ secret: 'x' } as Config)
    const dash = serverProps(components(out).views?.dashboard?.Component) as {
      kit: { search: boolean }
    }
    expect(dash.kit.search).toBe(true)
  })

  it('widgety prehľadu sú v admin.dependencies (import mapa), existujúce ostanú', () => {
    const widget = { path: '/components/admin/Widget#Widget', serverProps: { a: 1 } }
    const out = adminKit({ brand, dashboard: { widgets: [widget] } })({
      secret: 'x',
      admin: { dependencies: { own: { type: 'function', path: '/x#y' } } },
    } as unknown as Config)

    expect((out as Config).admin?.dependencies).toEqual({
      own: { type: 'function', path: '/x#y' },
      'kit-dashboard-widget-0': { type: 'component', path: '/components/admin/Widget#Widget' },
    })
  })

  it('kolekcie dostanú hooky, ktoré vymažú cache počtov; vlastné hooky ostanú', async () => {
    const own = () => undefined
    const out = adminKit({ brand })({
      secret: 'x',
      collections: [{ slug: 'posts', fields: [], hooks: { afterChange: [own] } }],
    } as unknown as Config) as Config
    const hooks = out.collections?.[0].hooks
    expect(hooks?.afterChange?.[0]).toBe(own)
    expect(hooks?.afterChange).toHaveLength(2)
    expect(hooks?.afterDelete).toHaveLength(1)

    type ChangeArgs = { doc: unknown; previousDoc?: unknown; operation: string }
    writeCount('users:1:posts', 7)
    const doc = { id: 1, _status: 'draft' }
    const afterChange = hooks?.afterChange?.[1] as (args: ChangeArgs) => unknown
    expect(await afterChange({ doc, operation: 'create' })).toBe(doc)
    expect(readCount('users:1:posts')).toBeUndefined()

    // Úprava bez zmeny stavu a koša (aj autosave) cache nechá.
    writeCount('users:1:posts', 7)
    await afterChange({ doc, previousDoc: { id: 1, _status: 'draft' }, operation: 'update' })
    expect(readCount('users:1:posts')).toBe(7)

    // Publikovanie a presun do koša počty menia.
    await afterChange({ doc, previousDoc: { id: 1, _status: 'published' }, operation: 'update' })
    expect(readCount('users:1:posts')).toBeUndefined()
    writeCount('users:1:posts', 7)
    await afterChange({
      doc: { ...doc, deletedAt: '2026-11-19T10:00:00.000Z' },
      previousDoc: { id: 1, _status: 'draft' },
      operation: 'update',
    })
    expect(readCount('users:1:posts')).toBeUndefined()

    writeCount('users:1:posts', 7)
    const afterDelete = hooks?.afterDelete?.[0] as (args: { doc: unknown }) => unknown
    expect(await afterDelete({ doc })).toBe(doc)
    expect(readCount('users:1:posts')).toBeUndefined()
  })

  it('globaly z „Naposledy upravené“ dostanú hook, ktorý vymaže cache ich dátumov', () => {
    const own = () => undefined
    const out = adminKit({ brand, dashboard: { recent: { globals: ['home'] } } })({
      secret: 'x',
      globals: [
        { slug: 'home', fields: [], hooks: { afterChange: [own] } },
        { slug: 'site', fields: [] },
      ],
    } as unknown as Config) as Config
    const [home, site] = out.globals ?? []
    expect(home.hooks?.afterChange?.[0]).toBe(own)
    expect(home.hooks?.afterChange?.[1]).toBe(revalidateRecentGlobals)
    expect(site.hooks?.afterChange).toBeUndefined()

    // Mimo Next servera (testy, seed) revalidateTag zlyhá → len log, dokument sa vráti.
    const doc = { id: 1 }
    const debug = vi.fn()
    const hook = revalidateRecentGlobals as unknown as (args: object) => unknown
    expect(hook({ doc, req: { payload: { logger: { debug } } } })).toBe(doc)

    const off = adminKit({ brand, dashboard: { recent: false } })({
      secret: 'x',
      globals: [{ slug: 'home', fields: [] }],
    } as unknown as Config) as Config
    expect(off.globals?.[0].hooks?.afterChange).toBeUndefined()
  })

  it('vlastný Nav a prehľad projektu majú prednosť, ostatné views ostanú', () => {
    const Nav = '/components/MyNav#MyNav'
    const dashboard = { Component: '/components/MyDash#MyDash' }
    const account = { Component: '/components/Account#Account' }
    const out = adminKit({ brand })({
      secret: 'x',
      admin: { components: { Nav, views: { dashboard, account } } },
    } as Config)

    expect(components(out).Nav).toBe(Nav)
    expect(components(out).views).toEqual({ dashboard, account })
  })
})
