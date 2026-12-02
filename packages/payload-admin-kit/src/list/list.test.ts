import type { CollectionConfig, Config, Field, FlattenedField, ListViewClientProps } from 'payload'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { defaultStatusLabels } from '../cells/labels'
import { Gallery } from './Gallery'
import { defaultListLabels } from './labels'
import {
  clientProps,
  cookieView,
  docPath,
  formatDate,
  gallerySelect,
  isAscending,
  needsRefresh,
  parseView,
  shownView,
  toggledSort,
  viewCookie,
  viewCookieValue,
} from './model'
import { statusOverride, withList } from './plugin'
import { peekSelect, resolvePeekFields, topLevelFieldNames } from './peekFields'
import { rowMenuItems } from './RowMenu'
import { bulkSummary } from './BulkActions'

vi.mock('@payloadcms/ui', () => ({
  useSelection: () => undefined,
  Link: ({ children, href, className }: { children: ReactNode; href: string; className: string }) =>
    createElement('a', { href, className }, children),
}))

describe('uložené zobrazenie', () => {
  it('cookie: názov bez dvojbodky, čítanie z hlavičky, neznáma hodnota = žiadna voľba', () => {
    expect(viewCookie('posts')).toBe('kit-list-view-posts')
    expect(viewCookie('schedule-slots')).toBe('kit-list-view-schedule-slots')
    expect(viewCookie('a:b c')).toBe('kit-list-view-a_b_c')
    const header = 'payload-token=x; kit-list-view-posts=table; kit-list-view-media=gallery'
    expect(cookieView(header, 'posts')).toBe('table')
    expect(cookieView(header, 'media')).toBe('gallery')
    expect(cookieView(header, 'pages')).toBeUndefined()
    expect(cookieView('kit-list-view-posts=kanban', 'posts')).toBeUndefined()
    expect(cookieView('', 'posts')).toBeUndefined()
    expect(parseView('table')).toBe('table')
    expect(parseView(undefined)).toBeUndefined()
    expect(viewCookieValue('posts', 'table')).toBe(
      'kit-list-view-posts=table; Path=/; Max-Age=31536000; SameSite=Lax',
    )
  })

  it('galéria len s dátami zo servera; refresh na galériu bez dát a na tabuľku po úpravách', () => {
    expect(shownView('gallery', 'gallery')).toBe('gallery')
    expect(shownView('gallery', 'table')).toBe('table')
    expect(shownView('table', 'gallery')).toBe('table')

    expect(needsRefresh('gallery', 'table', false)).toBe(true)
    expect(needsRefresh('gallery', 'gallery', true)).toBe(false)
    expect(needsRefresh('table', 'gallery', false)).toBe(false)
    expect(needsRefresh('table', 'gallery', true)).toBe(true)
  })
})

describe('radenie a formát', () => {
  it('Najnovšie ↔ Najstaršie', () => {
    expect(isAscending('-publishedAt', 'publishedAt')).toBe(false)
    expect(isAscending('publishedAt', 'publishedAt')).toBe(true)
    expect(isAscending(['publishedAt'], 'publishedAt')).toBe(true)
    expect(toggledSort('-publishedAt', 'publishedAt')).toBe('publishedAt')
    expect(toggledSort('publishedAt', 'publishedAt')).toBe('-publishedAt')
    expect(toggledSort(undefined, 'publishedAt')).toBe('publishedAt')
  })

  it('dátum v jazyku adminu a časovom pásme', () => {
    expect(formatDate('2026-11-12T11:00:00.000Z', 'sk', 'Europe/Bratislava')).toBe(
      '12. novembra 2026',
    )
    expect(formatDate(null, 'sk')).toBe('')
    expect(formatDate('zajtra', 'sk')).toBe('zajtra')
  })

  it('cesta v náhľade', () => {
    expect(docPath('bronz-v-parizi', 'blog/')).toBe('/blog/bronz-v-parizi')
    expect(docPath('o-nas', '/')).toBe('/o-nas')
    expect(docPath('', 'blog/')).toBeUndefined()
    expect(docPath(undefined)).toBeUndefined()
  })

  it('clientProps nepustí serverové props (payload, user …) do klienta', () => {
    const props = {
      collectionSlug: 'posts',
      columnState: [],
      hasCreatePermission: true,
      newDocumentURL: '/admin/collections/posts/create',
      viewType: 'list',
      Table: 'tabuľka',
      payload: {},
      user: { id: 1 },
      i18n: {},
    } as unknown as ListViewClientProps
    expect(Object.keys(clientProps(props)).sort()).toEqual([
      'Table',
      'collectionSlug',
      'columnState',
      'hasCreatePermission',
      'newDocumentURL',
      'viewType',
    ])
  })
})

const collection = (over: Partial<CollectionConfig>): CollectionConfig => ({
  slug: 'posts',
  fields: [{ name: 'title', type: 'text' }],
  ...over,
})

const config = (collections: CollectionConfig[]) => ({ collections }) as Config

describe('polia galérie', () => {
  it('celé polia najvyššej úrovne (nie `cover.image`), titulok a stav len keď dávajú zmysel', () => {
    expect(
      gallerySelect(
        { image: 'cover.image', date: 'publishedAt', url: { field: 'slug' } },
        { useAsTitle: 'title', drafts: true },
      ),
    ).toEqual({ title: true, _status: true, cover: true, publishedAt: true, slug: true })
    expect(gallerySelect({ date: 'publishedAt' }, { useAsTitle: 'id', drafts: false })).toEqual({
      publishedAt: true,
    })
  })
})

describe('withList', () => {
  it('pole _status s bunkou stavu len kolekciám s draftmi (bez options, aby sa nezdvojili)', () => {
    const out = withList(
      config([
        collection({ slug: 'posts', versions: { drafts: true } }),
        collection({ slug: 'trainers' }),
        collection({ slug: 'logs', versions: { drafts: false } }),
      ]),
    )
    const [posts, trainers, logs] = out.collections ?? []
    const status = posts.fields.at(-1)
    expect(status).toMatchObject({
      name: '_status',
      type: 'select',
      options: [],
      admin: { components: { Cell: { path: '@gym-cms/admin-kit/rsc#StatusCell' } } },
    })
    expect(status && 'validate' in status && status.validate?.('draft' as never, {} as never)).toBe(
      true,
    )
    expect(trainers.fields).toHaveLength(1)
    expect(logs.fields).toHaveLength(1)
  })

  it('popisok stavu = preklad Payloadu, vlastné popisky stavov idú do bunky', () => {
    const field = statusOverride({ ...defaultStatusLabels, draft: 'Rozpísané' })
    const t = (key: string) => `[${key}]`
    expect(typeof field.label === 'function' && field.label({ t } as never)).toBe(
      '[version:status]',
    )
    const cell = field.admin?.components?.Cell
    expect(cell && typeof cell === 'object' && cell.clientProps).toMatchObject({
      labels: { draft: 'Rozpísané' },
    })
  })

  it('status: false, existujúce _status a vlastný List view projektu ostanú', () => {
    const own = collection({
      versions: { drafts: true },
      fields: [{ name: '_status', type: 'select', options: ['draft'] }],
      admin: { components: { views: { list: { Component: '/own#List' } } } },
    })
    const [kept] = withList(config([own]), { gallery: { posts: {} } }).collections ?? []
    expect(kept.fields).toHaveLength(1)
    expect(kept.admin?.components?.views?.list?.Component).toBe('/own#List')

    const [off] =
      withList(config([collection({ versions: { drafts: true } })]), { status: false })
        .collections ?? []
    expect(off.fields).toHaveLength(1)
  })

  it('galéria: vlastný List view s nastaveniami a textami', () => {
    const [posts, pages] =
      withList(config([collection({}), collection({ slug: 'pages' })]), {
        gallery: { posts: { image: 'cover.image', date: 'publishedAt' } },
        labels: { gallery: 'Mriežka' },
      }).collections ?? []
    expect(posts.admin?.components?.views?.list?.Component).toEqual({
      path: '@gym-cms/admin-kit/rsc#ListView',
      serverProps: {
        kit: {
          gallery: { image: 'cover.image', date: 'publishedAt' },
          workspace: {},
          labels: { ...defaultListLabels, gallery: 'Mriežka' },
          statusLabels: defaultStatusLabels,
        },
      },
    })
    expect(pages.admin?.components?.views?.list).toBeUndefined()
  })

  it('pracovná plocha bez galérie: List view kitu len s workspace', () => {
    const [trainers] =
      withList({ collections: [{ slug: 'trainers', fields: [] }] } as unknown as Config, {
        workspace: { trainers: { bulk: { duplicate: true } } },
      }).collections ?? []
    expect(trainers.admin?.components?.views?.list?.Component).toEqual({
      path: '@gym-cms/admin-kit/rsc#ListView',
      serverProps: {
        kit: {
          workspace: { bulk: { duplicate: true } },
          labels: defaultListLabels,
          statusLabels: defaultStatusLabels,
        },
      },
    })
  })

  it('config bez kolekcií: len endpoint rýchlych zápisov a texty editorov', () => {
    const out = withList({} as Config, { editLabels: { none: 'Nič' } })
    expect(out.collections).toBeUndefined()
    expect(out.endpoints).toEqual([
      expect.objectContaining({ path: '/kit/patch', method: 'post' }),
      expect.objectContaining({ path: '/kit/reorder', method: 'post' }),
    ])
    expect(out.admin?.components?.providers).toEqual([
      {
        path: '@gym-cms/admin-kit/rsc#EditLabelsProvider',
        clientProps: { labels: { none: 'Nič' } },
      },
    ])
  })
})

describe('Gallery', () => {
  it('karty: tlačidlo s aria-pressed, obrázok alebo šrafovaná plocha, štítok stavu', () => {
    const out = renderToStaticMarkup(
      createElement(Gallery, {
        items: [
          {
            id: '1',
            title: 'Bronz z majstrovstiev',
            href: '/admin/collections/posts/1',
            status: 'published',
            category: 'Zápasy',
            date: '10. októbra 2026',
            image: '/m/bronz.webp',
          },
          { id: '2', title: 'Koncept', href: '/admin/collections/posts/2', status: 'draft' },
        ],
        labels: defaultListLabels,
        pluralLabel: 'Články',
        statusLabels: defaultStatusLabels,
      }),
    )
    expect(out).toContain('<ul class="kit-gallery" aria-label="Články">')
    expect(
      out.match(/<button type="button" class="kit-gallery-card" aria-pressed="false"/g),
    ).toHaveLength(2)
    expect(out).toContain('src="/m/bronz.webp"')
    expect(out).toContain('<span class="kit-gallery-card__image" aria-hidden="true"></span>')
    expect(out).toContain('kit-status-pill--ok kit-status-pill--small')
    expect(out).toContain('kit-status-pill--warn kit-status-pill--small')
    expect(out).toContain('10. októbra 2026')
    // náhľad je zatvorený
    expect(out).not.toContain('kit-peek')
  })
})

describe('menu ⋯ riadku', () => {
  it('položky podľa oprávnení: duplikát len s vytvorením, zmazanie len s delete', () => {
    expect(rowMenuItems({ canCreate: true, canDelete: true })).toEqual([
      'open',
      'duplicate',
      'copy',
      'delete',
    ])
    expect(rowMenuItems({ canCreate: false, canDelete: false })).toEqual(['open', 'copy'])
  })
})

describe('polia peeku', () => {
  const fields = [
    { name: 'featured', type: 'checkbox', label: 'Hlavný článok' },
    {
      name: 'category',
      type: 'select',
      label: 'Kategória',
      required: true,
      options: [{ label: 'Zápasy', value: 'zapasy' }, 'klub'],
      admin: { components: { Cell: { path: 'x', clientProps: { colors: { zapasy: 'pink' } } } } },
    },
    {
      name: 'trainer',
      type: 'relationship',
      relationTo: 'trainers',
      label: 'Tréner',
      admin: { components: { Cell: { path: 'x', clientProps: { imagePath: 'photo.image' } } } },
    },
    { name: 'publishedAt', type: 'date', label: 'Dátum' },
    { name: 'number', type: 'number', label: 'Číslo' },
    { name: 'tags', type: 'array', label: 'Štítky', fields: [] },
    { name: 'many', type: 'select', hasMany: true, options: [] },
  ] as unknown as FlattenedField[]
  const ctx = {
    useAsTitle: (slug: string) => (slug === 'trainers' ? 'name' : undefined),
    timeZone: 'Europe/Bratislava',
  }

  it('editor podľa typu, farby/fotka z bunky kitu, pásmo z configu', () => {
    expect(
      resolvePeekFields(fields, ['featured', 'category', 'trainer', 'publishedAt', 'number'], ctx),
    ).toEqual([
      { name: 'featured', label: 'Hlavný článok', required: false, kind: 'toggle' },
      {
        name: 'category',
        label: 'Kategória',
        required: true,
        kind: 'select',
        options: [
          { value: 'zapasy', label: 'Zápasy', color: 'pink' },
          { value: 'klub', label: 'klub', color: 'gray' },
        ],
      },
      {
        name: 'trainer',
        label: 'Tréner',
        required: false,
        kind: 'relation',
        relationTo: 'trainers',
        titleField: 'name',
        imagePath: 'photo.image',
      },
      {
        name: 'publishedAt',
        label: 'Dátum',
        required: false,
        kind: 'date',
        timeZone: 'Europe/Bratislava',
      },
      { name: 'number', label: 'Číslo', required: false, kind: 'text', number: true },
    ])
  })

  it('neznáme pole alebo nepodporovaný typ je chyba configu', () => {
    expect(() => resolvePeekFields(fields, ['nie'], ctx)).toThrow(/nie je v kolekcii/)
    expect(() => resolvePeekFields(fields, ['tags'], ctx)).toThrow(/upraviť nedá/)
    expect(() => resolvePeekFields(fields, ['many'], ctx)).toThrow(/upraviť nedá/)
  })

  it('dotaz len s poliami peeku (najvyššia úroveň)', () => {
    expect(peekSelect(['category', 'cover.image', undefined, '_status'])).toEqual({
      category: true,
      cover: true,
      _status: true,
    })
  })

  it('polia najvyššej úrovne cez riadky a nepomenované záložky; withList odmietne neznáme', () => {
    const raw = [
      { type: 'row', fields: [{ name: 'a', type: 'text' }] },
      {
        type: 'tabs',
        tabs: [
          { label: 'X', fields: [{ name: 'b', type: 'text' }] },
          { name: 'seo', fields: [] },
        ],
      },
      { name: 'c', type: 'text' },
    ] as unknown as Field[]
    expect(topLevelFieldNames(raw)).toEqual(['a', 'b', 'seo', 'c'])
    expect(() =>
      withList({ collections: [{ slug: 'trainers', fields: raw }] } as unknown as Config, {
        workspace: { trainers: { peek: ['zle'] } },
      }),
    ).toThrow(/trainers\.peek: pole „zle“/)
  })
})

describe('hromadné akcie', () => {
  it('súhrn: hotovo a chyby', () => {
    expect(bulkSummary(3, 0, defaultListLabels)).toBe('Hotovo: 3')
    expect(bulkSummary(2, 1, defaultListLabels)).toBe('Hotovo: 2 · Nepodarilo sa: 1')
    expect(bulkSummary(0, 2, defaultListLabels)).toBe('Nepodarilo sa: 2')
  })
})

describe('ručné poradie', () => {
  it('prečísluje po 10 a vráti len zmenené', async () => {
    const { renumber, moveId, dropIndex } = await import('./reorder')
    const current = new Map<string, unknown>([
      ['1', 10],
      ['2', 2],
      ['3', 30],
    ])
    expect(renumber([1, 2, 3], current)).toEqual([{ id: 2, value: 20 }])
    expect(renumber([3, 1, 2], current)).toEqual([
      { id: 3, value: 10 },
      { id: 1, value: 20 },
      { id: 2, value: 30 },
    ])
    expect(moveId(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveId(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
    const boxes = [
      { top: 0, height: 40 },
      { top: 40, height: 40 },
      { top: 80, height: 40 },
    ]
    expect(dropIndex(boxes, 10)).toBe(0)
    expect(dropIndex(boxes, 61)).toBe(2)
    expect(dropIndex(boxes, 200)).toBe(3)
  })

  it('withList: pole poradia musí byť číselné, kolekcia dostane 100 na stranu', () => {
    const fields = [
      { type: 'row', fields: [{ name: 'order', type: 'number' }] },
      { name: 'name', type: 'text' },
    ]
    const [trainers] =
      withList({ collections: [{ slug: 'trainers', fields }] } as unknown as Config, {
        workspace: { trainers: { reorder: 'order' } },
      }).collections ?? []
    expect(trainers.admin?.pagination?.defaultLimit).toBe(100)
    expect(() =>
      withList({ collections: [{ slug: 'trainers', fields }] } as unknown as Config, {
        workspace: { trainers: { reorder: 'name' } },
      }),
    ).toThrow(/číselné pole/)
  })
})
