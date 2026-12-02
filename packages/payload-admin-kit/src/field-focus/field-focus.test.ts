import type { Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { defaultFieldFocusLabels } from './labels'
import {
  docFromAdminPath,
  fieldIdOf,
  fieldLabelMap,
  findField,
  type KitField,
  pathFromFieldId,
} from './model'
import { withFieldFocus } from './plugin'
import {
  fieldAttrs,
  fieldDocKey,
  fieldSelector,
  isFieldPath,
  isTrustedMessage,
  MESSAGE,
  originOf,
  parseFieldMessage,
  schemaPathOf,
} from './protocol'

const home: KitField[] = [
  {
    type: 'tabs',
    tabs: [
      {
        name: 'hero',
        label: 'Úvod (video)',
        fields: [
          { type: 'text', name: 'eyebrow', label: 'Nadpis nad titulkom' },
          { type: 'textarea', name: 'title', label: 'Titulok' },
          {
            type: 'row',
            fields: [
              { type: 'text', name: 'caption', label: { sk: 'Popiska videa', en: 'Caption' } },
            ],
          },
        ],
      },
      {
        name: 'story',
        label: 'Príbeh klubu',
        fields: [
          {
            type: 'array',
            name: 'facts',
            label: 'Fakty',
            fields: [{ type: 'row', fields: [{ type: 'text', name: 'value', label: 'Hodnota' }] }],
          },
        ],
      },
      {
        label: 'Kapitoly',
        fields: [
          {
            type: 'array',
            name: 'chapters',
            label: 'Kapitoly',
            fields: [{ type: 'text', name: 'title', label: 'Nadpis' }],
          },
        ],
      },
    ],
  },
]

const post: KitField[] = [
  { type: 'text', name: 'title', label: 'Titulok' },
  { type: 'richText', name: 'content', label: 'Text článku' },
  {
    type: 'tabs',
    tabs: [
      {
        label: 'O článku',
        fields: [
          {
            type: 'row',
            fields: [
              { type: 'text', name: 'event', label: 'Podujatie' },
              { type: 'text', name: 'location', label: 'Miesto' },
            ],
          },
        ],
      },
      {
        label: 'SEO',
        name: 'seo',
        fields: [
          {
            type: 'group',
            name: 'og',
            label: 'Zdieľanie',
            fields: [{ type: 'text', name: 'title' }],
          },
        ],
      },
    ],
  },
  {
    type: 'collapsible',
    label: 'Ďalšie',
    fields: [
      {
        type: 'blocks',
        name: 'layout',
        label: 'Bloky',
        blocks: [
          { slug: 'quote', fields: [{ type: 'text', name: 'quote', label: 'Citát' }] },
          { slug: 'cta', fields: [{ type: 'text', name: 'button', label: 'Tlačidlo' }] },
        ],
      },
    ],
  },
]

describe('field-focus: protokol', () => {
  it('kľúč dokumentu a atribúty', () => {
    expect(fieldDocKey({ collection: 'posts', id: 12 })).toBe('posts:12')
    expect(fieldDocKey({ global: 'home' })).toBe('global:home')
    expect(fieldAttrs({ global: 'home' }, 'hero.title')).toEqual({
      'data-field': 'hero.title',
      'data-field-doc': 'global:home',
    })
    expect(fieldAttrs({ global: 'home' }, 'hero"] , a[x')).toBeUndefined()
  })

  it('cesta poľa je len dáta', () => {
    for (const ok of ['title', 'hero.title', 'story.facts.0.value', '_status', 'seo.og.title']) {
      expect(isFieldPath(ok)).toBe(true)
    }
    for (const bad of [
      '',
      '0.title',
      'hero..title',
      'hero.',
      'a"]',
      'a b',
      'javascript:alert(1)',
      'x'.repeat(201),
      null,
      42,
    ]) {
      expect(isFieldPath(bad)).toBe(false)
    }
    expect(schemaPathOf('story.facts.2.value')).toBe('story.facts.value')
  })

  it('parseFieldMessage prijme len známe a úplné správy', () => {
    expect(parseFieldMessage({ type: MESSAGE.ready })).toEqual({ type: MESSAGE.ready })
    expect(parseFieldMessage({ type: MESSAGE.focus, doc: 'posts:1', path: 'title' })).toEqual({
      type: MESSAGE.focus,
      doc: 'posts:1',
      path: 'title',
    })
    expect(parseFieldMessage({ type: MESSAGE.focus, doc: 'posts:1', path: 'x"]' })).toBeNull()
    expect(parseFieldMessage({ type: MESSAGE.focus, doc: 'a b', path: 'title' })).toBeNull()
    expect(parseFieldMessage({ type: MESSAGE.highlight, doc: 'global:home', path: null })).toEqual({
      type: MESSAGE.highlight,
      doc: 'global:home',
      path: null,
    })
    expect(parseFieldMessage({ type: MESSAGE.targets, doc: 'global:home', count: -1 })).toBeNull()
    expect(
      parseFieldMessage({
        type: MESSAGE.init,
        doc: 'global:home',
        labels: { 'hero.title': 'Titulok', 'bad key': 'x', 'hero.lede': 5 },
      }),
    ).toEqual({ type: MESSAGE.init, doc: 'global:home', labels: { 'hero.title': 'Titulok' } })
    expect(parseFieldMessage({ type: MESSAGE.view, scale: 0.58 })).toEqual({
      type: MESSAGE.view,
      scale: 0.58,
    })
    for (const scale of [0, -1, 100, Number.NaN, Infinity, '0.5']) {
      expect(parseFieldMessage({ type: MESSAGE.view, scale })).toBeNull()
    }
    expect(parseFieldMessage({ type: 'payload-live-preview', data: {} })).toBeNull()
    expect(parseFieldMessage('kit:focus-field')).toBeNull()
    expect(parseFieldMessage(null)).toBeNull()
  })

  it('originOf: len http(s), relatívne voči base', () => {
    expect(originOf('/next/preview?slug=a', 'https://example.com/admin')).toBe(
      'https://example.com',
    )
    expect(originOf('http://localhost:3000/x')).toBe('http://localhost:3000')
    expect(originOf('javascript:alert(1)')).toBeNull()
    expect(originOf('data:text/html,x')).toBeNull()
    expect(originOf('/x')).toBeNull()
    expect(originOf(null)).toBeNull()
  })

  it('isTrustedMessage vyžaduje origin aj okno', () => {
    const win = {}
    const expected = { origin: 'https://a.sk', source: win }
    expect(isTrustedMessage({ origin: 'https://a.sk', source: win }, expected)).toBe(true)
    expect(isTrustedMessage({ origin: 'https://evil.sk', source: win }, expected)).toBe(false)
    expect(isTrustedMessage({ origin: 'https://a.sk', source: {} }, expected)).toBe(false)
    expect(isTrustedMessage({ origin: 'null', source: win }, { origin: 'null', source: win })).toBe(
      false,
    )
    expect(
      isTrustedMessage({ origin: 'https://a.sk', source: null }, { ...expected, source: null }),
    ).toBe(false)
  })

  it('fieldSelector escapuje hodnoty', () => {
    const escape = (v: string) => v.replace(/[^\w-]/g, (c) => `\\${c}`)
    expect(fieldSelector('global:home', 'hero.title', escape)).toBe(
      '[data-field-doc="global\\:home"][data-field="hero\\.title"]',
    )
    expect(fieldSelector('posts:1', null, escape)).toBe('[data-field-doc="posts\\:1"][data-field]')
  })
})

describe('field-focus: model', () => {
  it('dokument z adresy editora', () => {
    expect(docFromAdminPath('/admin/collections/posts/12')).toEqual({
      key: 'posts:12',
      collectionSlug: 'posts',
    })
    expect(docFromAdminPath('/admin/globals/home')).toEqual({
      key: 'global:home',
      globalSlug: 'home',
    })
    expect(docFromAdminPath('/cms/globals/trainings-page', '/cms/')).toEqual({
      key: 'global:trainings-page',
      globalSlug: 'trainings-page',
    })
    for (const other of [
      '/admin',
      '/admin/collections/posts',
      '/admin/collections/posts/create',
      '/admin/collections/posts/12/versions',
      '/admin/globals/home/api',
      '/blog/clanok',
      '/administrator/globals/home',
      '/admin/collections/posts/%E0%A4%A',
    ]) {
      expect(docFromAdminPath(other)).toBeNull()
    }
  })

  it('findField: záložky na ceste a názov poľa', () => {
    expect(findField(post, 'title')).toEqual({ tabs: [], label: 'Titulok' })
    expect(findField(post, 'location')).toEqual({
      tabs: [{ index: 0, labels: ['O článku', 'SEO'] }],
      label: 'O článku · Miesto',
    })
    expect(findField(post, 'seo.og.title')).toEqual({
      tabs: [{ index: 1, labels: ['O článku', 'SEO'] }],
      label: 'Zdieľanie · title',
    })
    expect(findField(post, 'layout.1.button')?.label).toBe('Bloky · Tlačidlo')
    expect(findField(home, 'hero.title')).toEqual({
      tabs: [{ index: 0, labels: ['Úvod (video)', 'Príbeh klubu', 'Kapitoly'] }],
      label: 'Úvod (video) · Titulok',
    })
    expect(findField(home, 'hero.caption', { language: 'sk' })?.label).toBe(
      'Úvod (video) · Popiska videa',
    )
    expect(findField(home, 'story.facts.3.value')).toEqual({
      tabs: [{ index: 1, labels: ['Úvod (video)', 'Príbeh klubu', 'Kapitoly'] }],
      label: 'Fakty · Hodnota',
    })
    expect(findField(home, 'chapters.0.title')?.tabs[0].index).toBe(2)
    // Pomenovaná záložka sa v ceste píše, nepomenovaná nie.
    expect(findField(home, 'title')).toBeNull()
    expect(findField(home, 'story.facts.value')).toBeNull()
    expect(findField(home, 'hero')).toBeNull()
    expect(findField(home, 'x"]')).toBeNull()
  })

  it('fieldLabelMap: cesty bez indexov', () => {
    const labels = fieldLabelMap(home, { language: 'sk' })
    expect(labels['hero.title']).toBe('Úvod (video) · Titulok')
    expect(labels['hero.caption']).toBe('Úvod (video) · Popiska videa')
    expect(labels['story.facts']).toBe('Príbeh klubu · Fakty')
    expect(labels['story.facts.value']).toBe('Fakty · Hodnota')
    expect(labels['chapters.title']).toBe('Kapitoly · Nadpis')
    expect(fieldLabelMap(post)['title']).toBe('Titulok')
    expect(fieldLabelMap(post)['layout.quote']).toBe('Bloky · Citát')
  })

  it('bloky z blockReferences (config.blocksMap): štítok aj cesta, cyklus sa nezacyklí', () => {
    const layout: KitField = {
      type: 'blocks',
      name: 'layout',
      label: 'Bloky',
      blockReferences: ['hero', 'section'],
    }
    const blocksMap = {
      hero: { slug: 'hero', fields: [{ type: 'text', name: 'lede', label: 'Perex' }] },
      // Sekcia obsahuje sama seba (vnorené rozloženie)
      section: { slug: 'section', fields: [{ ...layout, name: 'inner', label: 'Vnútro' }] },
    }
    const labels = fieldLabelMap([layout], undefined, blocksMap)
    expect(labels['layout.lede']).toBe('Bloky · Perex')
    expect(labels['layout.inner.lede']).toBe('Vnútro · Perex')
    expect(findField([layout], 'layout.0.lede', undefined, blocksMap)?.label).toBe('Bloky · Perex')
  })

  it('id prvku formulára ↔ cesta', () => {
    expect(fieldIdOf('story.facts.0.value')).toBe('field-story__facts__0__value')
    expect(pathFromFieldId('field-story__facts__0__value')).toBe('story.facts.0.value')
    expect(pathFromFieldId('field-title')).toBe('title')
    // Pole v drawri (`-2`) a iné prvky.
    expect(pathFromFieldId('field-title-2')).toBeNull()
    expect(pathFromFieldId('title')).toBeNull()
    expect(pathFromFieldId(undefined)).toBeNull()
  })
})

describe('field-focus: plugin', () => {
  const base = { admin: { components: { providers: ['/A#B'] } } } as unknown as Config

  const livePreview = { url: () => '/next/preview', globals: ['home'] }

  it('pridá provider za providery projektu so slovenskými textami', () => {
    const out = withFieldFocus(base, { livePreview, fieldFocus: { labels: { hint: 'Klikni' } } })
    expect(out.admin?.components?.providers).toEqual([
      '/A#B',
      {
        path: '@gym-cms/admin-kit/rsc#FieldFocusProvider',
        clientProps: { kit: { labels: { ...defaultFieldFocusLabels, hint: 'Klikni' } } },
      },
    ])
  })

  it('bez živého náhľadu alebo s fieldFocus: false bez providera', () => {
    expect(withFieldFocus(base, {})).toBe(base)
    expect(withFieldFocus(base, { livePreview, fieldFocus: false })).toBe(base)
    const kit = adminKit({ brand: { name: 'GG' }, command: false, livePreview, fieldFocus: false })(
      {} as Config,
    ) as Config
    expect(JSON.stringify(kit.admin?.components?.providers ?? [])).not.toContain('FieldFocus')
  })

  it('adminKit ho zapne spolu so živým náhľadom', () => {
    const kit = adminKit({ brand: { name: 'GG' }, command: false, livePreview })(
      {} as Config,
    ) as Config
    expect(JSON.stringify(kit.admin?.components?.providers)).toContain('FieldFocusProvider')
  })
})
