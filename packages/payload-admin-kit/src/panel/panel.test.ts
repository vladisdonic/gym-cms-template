import type { CollectionConfig, Config, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { PANEL_FIELD } from '../edit/plugin'
import { adminKit } from '../index'
import { defaultPanelLabels } from './labels'
import { SERP_FIELD } from './plugin'
import { panelTabs, sidebarLayout, tabOfPath, tabsWithErrors, topLevelNames } from './model'

const brand = { name: 'Testovací web' }

const sidebar = { position: 'sidebar' as const }
const fields: Field[] = [
  { name: 'title', type: 'text' },
  { type: 'row', admin: sidebar, fields: [{ name: 'slug', type: 'text' }] },
  { name: 'category', type: 'text', admin: sidebar },
  {
    name: 'cover',
    type: 'group',
    admin: sidebar,
    fields: [{ name: 'image', type: 'upload', relationTo: 'media' }],
  },
  {
    name: 'seo',
    type: 'group',
    admin: sidebar,
    fields: [{ name: 'title', type: 'text' }],
  },
  { name: 'note', type: 'ui', admin: { ...sidebar, components: { Field: 'x' } } },
]

describe('panel dokumentu — záložky polí', () => {
  it('mená na najvyššej úrovni: row a tabs bez mena prejdú dovnútra', () => {
    expect(topLevelNames(fields[1] as Field)).toEqual(['slug'])
    expect(
      topLevelNames({
        type: 'tabs',
        tabs: [
          { label: 'A', fields: [{ name: 'a', type: 'text' }] },
          { name: 'b', label: 'B', fields: [] },
        ],
      }),
    ).toEqual(['a', 'b'])
  })

  it('polia bočného panela: SEO podľa options, ostatné Stránka; ui a hlavný stĺpec nie', () => {
    const { paths, byIndex } = sidebarLayout(fields, ['seo'])
    expect(paths).toEqual({ slug: 'page', category: 'page', cover: 'page', seo: 'seo' })
    expect([...byIndex.entries()]).toEqual([
      [1, 'page'],
      [2, 'page'],
      [3, 'page'],
      [4, 'seo'],
    ])
  })

  it('záložka cesty podľa prvej časti; pole mimo panela null', () => {
    const { paths } = sidebarLayout(fields, ['seo'])
    expect(tabOfPath(paths, 'seo.title')).toBe('seo')
    expect(tabOfPath(paths, 'cover.image')).toBe('page')
    expect(tabOfPath(paths, 'slug')).toBe('page')
    expect(tabOfPath(paths, 'title')).toBeNull()
  })

  it('záložky s chybou v poradí tablistu, bez duplicít', () => {
    const { paths } = sidebarLayout(fields, ['seo'])
    expect(tabsWithErrors(paths, ['seo.title', 'title', 'cover.image', 'seo.title'])).toEqual([
      'page',
      'seo',
    ])
    expect(tabsWithErrors(paths, ['title'])).toEqual([])
  })

  it('SEO len s poľami, Verzie len s verziami', () => {
    expect(panelTabs({ seo: false, versions: false })).toEqual(['page'])
    expect(panelTabs({ seo: true, versions: true })).toEqual(['page', 'seo', 'versions'])
    expect(panelTabs({ seo: false, versions: true })).toEqual(['page', 'versions'])
  })
})

describe('adminKit — panel dokumentu', () => {
  const posts: CollectionConfig = { slug: 'posts', versions: { drafts: true }, fields }
  const trainers: CollectionConfig = {
    slug: 'trainers',
    fields: [{ name: 'name', type: 'text', admin: sidebar }],
  }
  const base = { secret: 'x', collections: [posts, trainers] } as Config
  const collection = (config: Config, slug: string) =>
    (config.collections ?? []).find((c) => c.slug === slug) as CollectionConfig

  it('edit.panel → DocPanel so záložkami a triedy polí; schéma bez zmeny', () => {
    const out = adminKit({
      docHeader: false,
      brand,
      edit: { panel: true },
      panel: { seo: { fields: ['seo'] } },
      versions: { timeZone: 'Europe/Bratislava' },
    })(base) as Config
    // Plugin zoznamov pridáva kolekciám s draftmi pole stavu na koniec — tu sa neporovnáva.
    const [panel, ...rest] = collection(out, 'posts').fields.slice(0, fields.length + 2)
    expect(panel).toMatchObject({
      name: PANEL_FIELD,
      type: 'ui',
      admin: {
        components: {
          Field: {
            path: '@gym-cms/admin-kit/rsc#DocPanel',
            clientProps: {
              kit: {
                tabs: ['page', 'seo', 'versions'],
                paths: { slug: 'page', category: 'page', cover: 'page', seo: 'seo' },
                timeZone: 'Europe/Bratislava',
                labels: defaultPanelLabels,
              },
            },
          },
        },
      },
    })
    const classOf = (f: Field) => (f.admin as { className?: string } | undefined)?.className
    expect(rest.map(classOf)).toEqual([
      undefined,
      'kit-panel-tab--page',
      'kit-panel-tab--page',
      'kit-panel-tab--page',
      'kit-panel-tab--seo',
      undefined,
      undefined,
    ])
    // Za poľami SEO je náhľad v Googli (ui); ostatné polia sa okrem className nemenia.
    const names = rest.map((f) => ('name' in f ? f.name : f.type))
    expect(names).toEqual(['title', 'row', 'category', 'cover', 'seo', SERP_FIELD, 'note'])
    expect(rest[5]).toMatchObject({
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: {
            path: '@gym-cms/admin-kit/rsc#SerpPreview',
            clientProps: {
              kit: {
                className: 'kit-panel-tab--seo',
                title: 'seo.title',
                description: 'seo.description',
                name: ['title'],
              },
            },
          },
        },
      },
    })

    const trainer = collection(out, 'trainers').fields[0]
    expect(trainer).toMatchObject({
      admin: { components: { Field: { clientProps: { kit: { tabs: ['page'] } } } } },
    })
  })

  it('panel.versions: false → bez záložky Verzie; bez edit.panel nič', () => {
    const noVersions = adminKit({
      brand,
      docHeader: false,
      edit: { panel: true },
      panel: { versions: false },
    })(base) as Config
    expect(collection(noVersions, 'posts').fields[0]).toMatchObject({
      admin: { components: { Field: { clientProps: { kit: { tabs: ['page'] } } } } },
    })
    const off = adminKit({ brand, docHeader: false, panel: { seo: { fields: ['seo'] } } })(
      base,
    ) as Config
    expect(collection(off, 'posts').fields[0]).toEqual(fields[0])
  })
})
