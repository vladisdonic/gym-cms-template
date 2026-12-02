import type { Block, Config, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { labelText, plainPath, refersTo, walkFields, type UsageContext } from './model'
import { usageItems, usageSources, type UsageHit } from './plugin'

const imageRef = (name: string, label: string): Field => ({
  name,
  label,
  type: 'group',
  fields: [
    { name: 'image', label: 'Fotka', type: 'upload', relationTo: 'media' },
    { name: 'alt', type: 'text' },
  ],
})

const gallery: Block = {
  slug: 'gallery',
  labels: { singular: 'Galéria', plural: 'Galérie' },
  fields: [{ name: 'items', type: 'array', fields: [imageRef('photo', 'Fotka')] }],
}
const pageHeader: Block = {
  slug: 'pageHeader',
  labels: { singular: 'Hlavička stránky', plural: 'Hlavičky' },
  fields: [imageRef('image', 'Fotka')],
}

const ctx = (target: string, id: string): UsageContext => ({
  target,
  id,
  lookup: (slug) => (slug === 'pageHeader' ? pageHeader : undefined),
  richTextBlocks: [gallery],
})

const postFields: Field[] = [
  { name: 'title', type: 'text' },
  imageRef('cover', 'Úvodná fotka'),
  { name: 'content', label: 'Text článku', type: 'richText' },
  {
    type: 'tabs',
    tabs: [
      {
        label: 'SEO',
        fields: [
          {
            name: 'seo',
            label: 'SEO',
            type: 'group',
            fields: [{ name: 'ogImage', type: 'upload', relationTo: 'media' }],
          },
        ],
      },
    ],
  },
]
const pageFields: Field[] = [
  { name: 'title', type: 'text' },
  { name: 'layout', type: 'blocks', blocks: [], blockReferences: ['pageHeader'] },
]
const slotFields: Field[] = [
  { name: 'trainer', label: 'Tréner', type: 'relationship', relationTo: 'trainers' },
  { name: 'helpers', type: 'relationship', relationTo: ['trainers', 'fighters'], hasMany: true },
]

const lexical = (...nodes: unknown[]) => ({ root: { type: 'root', children: nodes } })

describe('použité na webe — schéma', () => {
  it('odkaz v skupine, v bloku cez blockReferences, v bloku richTextu a polymorfný', () => {
    expect(refersTo(postFields, ctx('media', '1'))).toBe(true)
    expect(refersTo(pageFields, ctx('media', '1'))).toBe(true)
    expect(refersTo(slotFields, ctx('trainers', '1'))).toBe(true)
    expect(refersTo(slotFields, ctx('fighters', '1'))).toBe(true)
    expect(refersTo(slotFields, ctx('media', '1'))).toBe(false)
    expect(
      refersTo([{ name: 'content', type: 'richText' }], {
        ...ctx('media', '1'),
        richTextBlocks: [],
      }),
    ).toBe(false)
  })
})

describe('použité na webe — prechod dátami', () => {
  it('článok: titulná fotka, galéria v texte, SEO; id ako číslo aj reťazec', () => {
    const post = {
      id: 7,
      title: 'PML',
      cover: { image: 40, alt: null },
      content: lexical(
        { type: 'paragraph', children: [{ type: 'text', text: 'x' }] },
        {
          type: 'block',
          fields: {
            blockType: 'gallery',
            items: [{ photo: { image: 28 } }, { photo: { image: 40 } }],
          },
        },
      ),
      seo: { ogImage: { id: 40, url: '/x.jpg' } },
    }
    expect(walkFields(post, postFields, ctx('media', '40'))).toEqual([
      { path: 'cover.image', where: 'Úvodná fotka' },
      { path: 'content.items.1.photo.image', where: 'Galéria' },
      { path: 'seo.ogImage', where: 'SEO' },
    ])
    expect(walkFields(post, postFields, ctx('media', '28'))).toEqual([
      { path: 'content.items.0.photo.image', where: 'Galéria' },
    ])
    expect(walkFields(post, postFields, ctx('media', '99'))).toEqual([])
  })

  it('stránka: blok z config.blocks s popisom bloku', () => {
    const page = { title: 'Leto', layout: [{ blockType: 'pageHeader', image: { image: 5 } }] }
    expect(walkFields(page, pageFields, ctx('media', '5'))).toEqual([
      { path: 'layout.0.image.image', where: 'Hlavička stránky' },
    ])
  })

  it('vzťah hasMany a polymorfný { relationTo, value }', () => {
    const slot = {
      trainer: 3,
      helpers: [
        { relationTo: 'fighters', value: 3 },
        { relationTo: 'trainers', value: 9 },
      ],
    }
    expect(walkFields(slot, slotFields, ctx('trainers', '3'))).toEqual([
      { path: 'trainer', where: 'Tréner' },
    ])
    expect(walkFields(slot, slotFields, ctx('trainers', '9'))).toEqual([
      { path: 'helpers', where: 'helpers' },
    ])
    expect(walkFields(slot, slotFields, ctx('fighters', '3'))).toEqual([
      { path: 'helpers', where: 'helpers' },
    ])
  })

  it('cesta na filter zoznamu len pre jednu cestu bez indexov', () => {
    expect(plainPath(['trainer', 'trainer'])).toBe('trainer')
    expect(plainPath(['trainer', 'coach'])).toBeNull()
    expect(plainPath(['layout.0.image.image'])).toBeNull()
    expect(labelText({ sk: 'Tréneri', en: 'Trainers' }, 'x')).toBe('Tréneri')
    expect(labelText(() => 'x', 'fallback')).toBe('fallback')
  })
})

describe('použité na webe — odpoveď endpointu', () => {
  const sources = usageSources({
    secret: 'x',
    collections: [
      {
        slug: 'posts',
        admin: { useAsTitle: 'title' },
        versions: { drafts: true },
        fields: postFields,
      },
      {
        slug: 'schedule-slots',
        labels: { singular: 'Termín', plural: 'Rozvrh' },
        fields: slotFields,
      },
    ],
    globals: [{ slug: 'home', label: 'Domov', fields: [imageRef('hero', 'Hero')] }],
  } as Config)
  const [posts, slots, home] = sources as [
    (typeof sources)[number],
    (typeof sources)[number],
    (typeof sources)[number],
  ]

  it('zdroje: koncepty, názov, globály', () => {
    expect(posts).toMatchObject({ kind: 'collection', drafts: true, useAsTitle: 'title' })
    expect(slots).toMatchObject({ drafts: false, label: 'Rozvrh' })
    expect(home).toMatchObject({ kind: 'global', label: 'Domov' })
  })

  it('riadky: dokument, globál, zlúčená skupina s filtrom; súčet', () => {
    const hits: UsageHit[] = [
      {
        source: posts,
        doc: { id: 1, title: 'PML' },
        matches: [
          { path: 'cover.image', where: 'Úvodná fotka' },
          { path: 'content.items.0.photo.image', where: 'Galéria' },
          { path: 'content.items.1.photo.image', where: 'Galéria' },
        ],
      },
      { source: home, doc: {}, matches: [{ path: 'hero.image', where: 'Hero' }] },
      { source: slots, doc: { id: 4 }, matches: [{ path: 'trainer', where: 'Tréner' }] },
      { source: slots, doc: { id: 5 }, matches: [{ path: 'trainer', where: 'Tréner' }] },
    ]
    expect(
      usageItems(hits, {
        adminRoute: '/admin',
        group: [{ collection: 'schedule-slots', label: 'Termíny rozvrhu' }],
        id: '3',
      }),
    ).toEqual({
      total: 4,
      items: [
        {
          kind: 'doc',
          title: 'PML',
          where: ['Úvodná fotka', 'Galéria'],
          href: '/admin/collections/posts/1',
        },
        { kind: 'global', title: 'Domov', where: ['Hero'], href: '/admin/globals/home' },
        {
          kind: 'group',
          title: 'Termíny rozvrhu',
          where: [],
          href: `/admin/collections/schedule-slots?${encodeURIComponent('where[trainer][equals]')}=3`,
          count: 2,
        },
      ],
    })
  })

  it('usage v options → endpoint; bez kolekcií nič', () => {
    const base = { secret: 'x', collections: [] } as unknown as Config
    const on = adminKit({ brand: { name: 'x' }, usage: { collections: ['media'] } })(base) as Config
    expect(on.endpoints?.map((e) => [e.path, e.method])).toContainEqual([
      '/kit-usage/:collection/:id',
      'get',
    ])
    const off = adminKit({ brand: { name: 'x' } })(base) as Config
    expect(off.endpoints?.some((e) => e.path === '/kit-usage/:collection/:id') ?? false).toBe(false)
  })
})

describe('použité na webe — cyklus blokov', () => {
  it('blok s vlastným richTextom nezacyklí kontrolu schémy', () => {
    const self: Block = { slug: 'nested', fields: [{ name: 'text', type: 'richText' }] }
    const c: UsageContext = { ...ctx('media', '1'), richTextBlocks: [self] }
    expect(refersTo([{ name: 'content', type: 'richText' }], c)).toBe(false)
  })
})
