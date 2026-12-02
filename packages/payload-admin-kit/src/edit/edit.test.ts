import type { CollectionConfig, Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { defaultCommandLabels } from '../command/labels'
import { defaultShortcutsLabels } from '../shortcuts/labels'
import { adminKit } from '../index'
import { defaultEditLabels } from './labels'
import { docStatus, formatDocDate } from './meta'
import { DOC_BLOCKS_CLASS, documentBlock, documentBlocks, fieldAt } from './config'
import { docUrl, oneLine, previewButtons, previewText, previewTitle, uploadRef } from './model'
import { PANEL_FIELD, writingFields, writingUrl } from './plugin'
import { readFlag, saveFlag } from '../shared/browser'
import { writingStorageKey } from './writing'

const brand = { name: 'Testovací web' }

const posts: CollectionConfig = {
  slug: 'posts',
  admin: { useAsTitle: 'title' },
  fields: [
    { name: 'title', type: 'text' },
    { name: 'lead', type: 'textarea', admin: { className: 'own' } },
    { name: 'content', type: 'richText' },
    { name: 'category', type: 'text', admin: { position: 'sidebar' } },
  ],
}
const trainers: CollectionConfig = {
  slug: 'trainers',
  fields: [{ name: 'name', type: 'text' }],
}
const base = { secret: 'x', collections: [posts, trainers] } as Config

const collection = (config: Config, slug: string) =>
  (config.collections ?? []).find((c) => c.slug === slug) as CollectionConfig

describe('adminKit — úprava záznamu (A3)', () => {
  it('edit.panel: true → panel dokumentu je prvé pole bočného panela (ui, mimo zoznamu)', () => {
    const out = adminKit({ brand, edit: { panel: true } })(base) as Config
    for (const slug of ['posts', 'trainers']) {
      const first = collection(out, slug).fields[0]
      expect(first).toMatchObject({
        name: PANEL_FIELD,
        type: 'ui',
        admin: {
          position: 'sidebar',
          disableListColumn: true,
          components: {
            Field: {
              path: '@gym-cms/admin-kit/rsc#DocPanel',
              clientProps: { kit: { edit: defaultEditLabels } },
            },
          },
        },
      })
    }
  })

  it('bez edit.panel panel nie je; zoznam slugov ho obmedzí', () => {
    const off = adminKit({ brand, docHeader: false })(base) as Config
    expect(collection(off, 'posts').fields).toHaveLength(4)
    const only = adminKit({ brand, docHeader: false, edit: { panel: ['trainers'] } })(
      base,
    ) as Config
    expect(collection(only, 'posts').fields[0]).toMatchObject({ name: 'title' })
    expect(collection(only, 'trainers').fields[0]).toMatchObject({ name: PANEL_FIELD })
  })

  it('režim písania: triedy polí stĺpca a prepínač v lište dokumentu', () => {
    const out = adminKit({
      brand,
      edit: { writing: { posts: { lead: 'lead' } }, labels: { writing: 'Písať' } },
    })(base) as Config
    const p = collection(out, 'posts')
    const cls = (name: string) =>
      (p.fields.find((f) => 'name' in f && f.name === name)?.admin as { className?: string })
        ?.className
    expect(cls('title')).toBe('kit-writing__title')
    expect(cls('lead')).toBe('own kit-writing__lead')
    expect(cls('content')).toBe('kit-writing__content')
    expect(cls('category')).toBeUndefined()
    // Ostatné moduly (napr. stavy R8) môžu do lišty pridať svoje sloty
    expect(p.admin?.components?.edit?.beforeDocumentControls).toEqual(
      expect.arrayContaining([
        {
          path: '@gym-cms/admin-kit/rsc#DocVersions',
          clientProps: { kit: { labels: { versions: defaultEditLabels.versions } } },
        },
        {
          path: '@gym-cms/admin-kit/rsc#WritingToggle',
          clientProps: {
            kit: { collection: 'posts', labels: { ...defaultEditLabels, writing: 'Písať' } },
          },
        },
      ]),
    )
    expect(JSON.stringify(collection(out, 'trainers').admin ?? {})).not.toContain('WritingToggle')
  })

  it('writingFields: titulok z useAsTitle, richText ako text, options majú prednosť', () => {
    expect(writingFields(posts, true)).toEqual({ title: 'title', content: 'content' })
    expect(writingFields(posts, { title: 'name', content: 'body', lead: 'lead' })).toEqual({
      title: 'name',
      lead: 'lead',
      content: 'body',
    })
    expect(writingFields(trainers, true)).toEqual({ title: 'title' })
  })

  it('paleta ⌘K je provider s akciami z prehľadu a textom z panela; command: false ju vypne', () => {
    const quickActions = [{ label: 'Nový článok', collection: 'posts' }]
    const out = adminKit({
      brand,
      nav: { icons: { posts: 'doc' }, labels: { home: 'Domov' } },
      dashboard: { quickActions },
      command: { collections: ['posts'], labels: { placeholder: 'Hľadaj' } },
    })(base) as Config
    expect(out.admin?.components?.providers).toContainEqual({
      path: '@gym-cms/admin-kit/rsc#CommandPalette',
      clientProps: {
        kit: {
          collections: ['posts'],
          actions: quickActions,
          limit: 5,
          debounce: 200,
          icons: { posts: 'doc' },
          labels: { ...defaultCommandLabels, home: 'Domov', placeholder: 'Hľadaj' },
          shortcuts: { goTo: {} },
        },
      },
    })

    const off = adminKit({ brand, command: false })(base) as Config
    expect(JSON.stringify(off.admin?.components?.providers ?? [])).not.toContain('CommandPalette')
  })

  it('klávesové skratky: provider za paletou, mapa G-skokov aj do palety; shortcuts: false ich vypne', () => {
    const goTo = { home: 'p', posts: 'c' }
    const out = adminKit({
      brand,
      nav: { labels: { home: 'Domov' } },
      // písmená sa zjednotia na malé, texty „Nový …“ z rýchlych akcií + command.newLabels
      shortcuts: { goTo: { home: 'P', posts: 'c' }, labels: { dialog: 'Skratky' } },
      dashboard: { quickActions: [{ label: 'Nový článok', collection: 'posts' }] },
      command: { newLabels: { trainers: 'Nový tréner' } },
    })(base) as Config
    const providers = out.admin?.components?.providers ?? []
    const paths = providers.map((p) => (typeof p === 'object' && p ? p.path : p))
    expect(paths.indexOf('@gym-cms/admin-kit/rsc#ShortcutsProvider')).toBeGreaterThan(
      paths.indexOf('@gym-cms/admin-kit/rsc#CommandPalette'),
    )
    expect(providers).toContainEqual({
      path: '@gym-cms/admin-kit/rsc#ShortcutsProvider',
      clientProps: {
        kit: {
          goTo,
          home: 'Domov',
          newLabels: { posts: 'Nový článok', trainers: 'Nový tréner' },
          labels: { ...defaultShortcutsLabels, dialog: 'Skratky' },
        },
      },
    })
    expect(JSON.stringify(providers)).toContain('"shortcuts":{"goTo":{"home":"p","posts":"c"}}')

    const off = adminKit({ brand, shortcuts: false })(base) as Config
    const offJson = JSON.stringify(off.admin?.components?.providers ?? [])
    expect(offJson).not.toContain('ShortcutsProvider')
    expect(offJson).not.toContain('"shortcuts":{')
  })

  it('klávesové skratky: neplatná alebo zdvojená mapa zastaví štart', () => {
    expect(() =>
      adminKit({ brand, shortcuts: { goTo: { posts: 'c', pages: 'c' } } })(base),
    ).toThrow(/písmeno „c“/)
    // preklep v slugu (kolekcia `trainer` neexistuje)
    expect(() =>
      adminKit({ brand, shortcuts: { goTo: { home: 'p', trainer: 'e' } } })(base),
    ).toThrow(/nie trainer/)
  })

  it('providery projektu ostávajú pred paletou', () => {
    const own = { ...base, admin: { components: { providers: ['/own#Provider'] } } } as Config
    const out = adminKit({ brand })(own) as Config
    expect(out.admin?.components?.providers?.[0]).toBe('/own#Provider')
    expect(out.admin?.components?.providers).toContainEqual(
      expect.objectContaining({ path: '@gym-cms/admin-kit/rsc#CommandPalette' }),
    )
  })
})

describe('režim písania — localStorage', () => {
  const memory = () => {
    const data = new Map<string, string>()
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    }
  }

  it('uloží a prečíta stav; bez záznamu platí fallback', () => {
    const storage = memory()
    const key = writingStorageKey('posts')
    expect(key).toBe('kit-writing:posts')
    expect(readFlag(storage, key, true)).toBe(true)
    expect(readFlag(storage, key, false)).toBe(false)
    saveFlag(storage, key, false)
    expect(readFlag(storage, key, true)).toBe(false)
    saveFlag(storage, key, true)
    expect(readFlag(storage, key, false)).toBe(true)
  })

  it('chyby úložiska (Safari súkromný režim, plné úložisko) nevyhodí', () => {
    const broken = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(readFlag(broken, 'k', true)).toBe(true)
    expect(() => saveFlag(broken, 'k', false)).not.toThrow()
    expect(readFlag(null, 'k', false)).toBe(false)
  })
})

describe('panel dokumentu — stav a dátumy', () => {
  it('stav ako Status Payloadu, bez draftov null', () => {
    const s = (hasPublishedDoc: boolean, unpublishedVersionCount: number) =>
      docStatus({ drafts: true, hasPublishedDoc, unpublishedVersionCount })
    expect(s(false, 0)).toBe('draft')
    expect(s(false, 3)).toBe('draft')
    expect(s(true, 0)).toBe('published')
    expect(s(true, 2)).toBe('changed')
    expect(docStatus({ drafts: false, hasPublishedDoc: true, unpublishedVersionCount: 0 })).toBe(
      null,
    )
  })

  it('dátum po slovensky, s časom; neplatný null', () => {
    const iso = new Date(2026, 10, 12, 18, 4).toISOString()
    expect(formatDocDate(iso)).toBe('12. 11. 2026')
    expect(formatDocDate(iso, { time: true })).toBe('12. 11. 2026 18:04')
    expect(formatDocDate('nie')).toBeNull()
    expect(formatDocDate(undefined)).toBeNull()
  })
})

describe('editor dokumentu', () => {
  const drafts: CollectionConfig = {
    slug: 'pages',
    admin: { useAsTitle: 'title' },
    versions: { drafts: true },
    fields: [
      { name: 'title', type: 'text', required: true },
      { type: 'row', fields: [{ name: 'slug', type: 'text' }] },
      { name: 'layout', type: 'blocks', blocks: [] },
    ],
  }
  const config = { secret: 'x', collections: [drafts, trainers] } as Config

  it('kolekcie s draftmi majú stav ako štítok (edit.Status); vlastný Status ostáva', () => {
    const out = adminKit({ brand })(config) as Config
    expect(collection(out, 'pages').admin?.components?.edit?.Status).toEqual({
      path: '@gym-cms/admin-kit/rsc#DocStatus',
      clientProps: {
        kit: {
          labels: {
            draft: defaultEditLabels.draft,
            published: defaultEditLabels.published,
            changed: defaultEditLabels.changed,
          },
        },
      },
    })
    expect(collection(out, 'trainers').admin?.components?.edit?.Status).toBeUndefined()
    const own = { path: './Own#Status' }
    const withOwn = {
      ...config,
      collections: [{ ...drafts, admin: { components: { edit: { Status: own } } } }],
    } as Config
    expect(
      collection(adminKit({ brand })(withOwn) as Config, 'pages').admin?.components?.edit?.Status,
    ).toBe(own)
  })

  it('titulok v dokumente je DocTitle s doménou a adresou zo slugu v row', () => {
    const out = adminKit({
      brand: { ...brand, domain: 'https://www.example.com/' },
      edit: { writing: { pages: true } },
    })(config) as Config
    const title = collection(out, 'pages').fields[0] as { admin?: { components?: object } }
    expect(title.admin?.components).toEqual({
      Field: {
        path: '@gym-cms/admin-kit/rsc#DocTitle',
        clientProps: {
          kit: {
            className: 'kit-writing__title',
            domain: 'www.example.com',
            url: { slug: 'slug' },
            labels: { edited: defaultEditLabels.edited, untitled: defaultEditLabels.untitled },
          },
        },
      },
    })
  })

  it('writingUrl: options, false, chýbajúci slug', () => {
    expect(writingUrl(drafts, true)).toEqual({ slug: 'slug' })
    expect(writingUrl(drafts, { url: { prefix: 'blog/' } })).toEqual({
      prefix: 'blog/',
      slug: 'slug',
    })
    expect(writingUrl(drafts, { url: false })).toBeUndefined()
    expect(writingUrl(trainers, true)).toBeUndefined()
  })

  it('vlastný Field titulku projektu má prednosť', () => {
    const own = { path: './Own#Title' }
    const withOwn = {
      ...config,
      collections: [
        {
          ...drafts,
          fields: [
            { name: 'title', type: 'text', admin: { components: { Field: own } } },
            ...drafts.fields.slice(1),
          ],
        },
      ],
    } as Config
    const out = adminKit({ brand, edit: { writing: { pages: true } } })(withOwn) as Config
    const title = collection(out, 'pages').fields[0] as {
      admin?: { components?: { Field?: unknown } }
    }
    expect(title.admin?.components?.Field).toBe(own)
  })

  it('oneLine a docUrl', () => {
    expect(oneLine('Letný\n kemp\r\n2027')).toBe('Letný kemp 2027')
    expect(docUrl('example.com', 'blog/', 'clanok')).toBe('example.com/blog/clanok')
    expect(docUrl(undefined, '/blog/', ' clanok ')).toBe('/blog/clanok')
    expect(docUrl('example.com', undefined, '')).toBeNull()
  })

  it('previewText: reťazec, Lexical JSON (odseky, odkaz), skrátenie po slovách', () => {
    const lexical = {
      root: {
        children: [
          {
            type: 'paragraph',
            children: [
              { text: 'Prvý ' },
              { type: 'link', children: [{ text: 'odkaz' }] },
              { text: '.' },
            ],
          },
          { type: 'heading', children: [{ text: 'Nadpis' }] },
          { type: 'list', children: [{ type: 'listitem', children: [{ text: 'bod' }] }] },
        ],
      },
    }
    expect(previewText(lexical)).toBe('Prvý odkaz. Nadpis bod')
    expect(previewText('  viac   medzier ')).toBe('viac medzier')
    expect(previewText('jeden dva tri štyri päť', 12)).toBe('jeden dva…')
    expect(previewText(null)).toBe('')
  })

  it('previewTitle, previewButtons, uploadRef', () => {
    expect(previewTitle('Riadok 1\n\nRiadok 2 ')).toEqual(['Riadok 1', 'Riadok 2'])
    expect(previewTitle(3)).toEqual([])
    expect(
      previewButtons(
        { buttons: [{ label: 'Prihlásiť' }, { label: ' ' }, {}] },
        { path: 'buttons', label: 'label' },
      ),
    ).toEqual(['Prihlásiť'])
    expect(uploadRef(7)).toEqual({ id: 7 })
    expect(
      uploadRef({ id: 7, url: '/a.jpg', thumbnailURL: '/t.jpg', mimeType: 'image/jpeg' }),
    ).toEqual({
      id: 7,
      src: '/t.jpg',
    })
    expect(uploadRef({ id: 8, url: '/v.mp4', mimeType: 'video/mp4' })).toBeNull()
    expect(uploadRef(null)).toBeNull()
  })

  it('documentBlock: Label s náhľadom, kolekcia uploadu z configu; documentBlocks: trieda a zbalené', () => {
    const block = documentBlock(
      {
        slug: 'hero',
        labels: { singular: 'Hlavička', plural: 'Hlavičky' },
        fields: [
          { name: 'title', type: 'text' },
          {
            name: 'image',
            type: 'group',
            fields: [{ name: 'image', type: 'upload', relationTo: 'media' }],
          },
        ],
      },
      { title: 'title', image: 'image.image' },
    )
    expect(block.admin?.components?.Label).toEqual({
      path: '@gym-cms/admin-kit/rsc#BlockPreview',
      clientProps: {
        title: 'title',
        image: 'image.image',
        label: 'Hlavička',
        imageCollection: 'media',
        labels: { emptyBlock: defaultEditLabels.emptyBlock },
      },
    })
    const field = documentBlocks({
      name: 'layout',
      type: 'blocks',
      blocks: [],
      admin: { className: 'own', initCollapsed: false },
    })
    expect(field.admin).toMatchObject({ className: `own ${DOC_BLOCKS_CLASS}`, initCollapsed: true })
  })

  it('fieldAt nájde pole cez row a tabs bez mena, nie cez pomenovanú skupinu bez cesty', () => {
    const fields = [
      { type: 'row', fields: [{ name: 'slug', type: 'text' }] },
      { type: 'tabs', tabs: [{ label: 'A', fields: [{ name: 'seo', type: 'text' }] }] },
      { name: 'group', type: 'group', fields: [{ name: 'inner', type: 'text' }] },
    ] as Parameters<typeof fieldAt>[0]
    expect(fieldAt(fields, 'slug')).toMatchObject({ name: 'slug' })
    expect(fieldAt(fields, 'seo')).toMatchObject({ name: 'seo' })
    expect(fieldAt(fields, 'inner')).toBeUndefined()
    expect(fieldAt(fields, 'group.inner')).toMatchObject({ name: 'inner' })
  })
})
