import type { CollectionConfig, Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { defaultPublishLabels } from './labels'
import {
  changedCount,
  changedFields,
  compareHref,
  dataFields,
  isFilled,
  normalize,
  publicUrl,
  valueAt,
} from './model'

const brand = { name: 'Testovací web', domain: 'example.sk' }

describe('dialóg publikovania — kontroly', () => {
  it('vyplnené pole: text bez medzier, číslo, pole, Lexical s textom alebo blokom', () => {
    expect(isFilled('  ')).toBe(false)
    expect(isFilled('Titulok')).toBe(true)
    expect(isFilled(0)).toBe(true)
    expect(isFilled(null)).toBe(false)
    expect(isFilled([])).toBe(false)
    expect(isFilled([1])).toBe(true)
    const lexical = (children: unknown[]) => ({ root: { type: 'root', children } })
    expect(isFilled(lexical([{ type: 'paragraph', children: [] }]))).toBe(false)
    expect(
      isFilled(lexical([{ type: 'paragraph', children: [{ type: 'text', text: 'A' }] }])),
    ).toBe(true)
    expect(isFilled(lexical([{ type: 'block', fields: {} }]))).toBe(true)
    expect(isFilled(lexical([{ type: 'upload', value: 4 }]))).toBe(true)
    expect(isFilled(lexical([{ type: 'horizontalrule' }]))).toBe(true)
    // Prázdne kontajnery a zalomenia nie sú text (nadpis, citát, zoznam bez textu)
    expect(isFilled(lexical([{ type: 'heading', tag: 'h2', children: [] }]))).toBe(false)
    expect(isFilled(lexical([{ type: 'quote', children: [{ type: 'linebreak' }] }]))).toBe(false)
    expect(
      isFilled(lexical([{ type: 'list', children: [{ type: 'listitem', children: [] }] }])),
    ).toBe(false)
    expect(
      isFilled(lexical([{ type: 'heading', children: [{ type: 'text', text: ' Nadpis ' }] }])),
    ).toBe(true)
    expect(isFilled({ image: null })).toBe(false)
    expect(isFilled({ image: 4 })).toBe(true)
  })

  it('hodnota na ceste skupiny', () => {
    expect(valueAt({ seo: { title: 'A' } }, 'seo.title')).toBe('A')
    expect(valueAt({ seo: null }, 'seo.title')).toBeUndefined()
  })
})

describe('dialóg publikovania — zmeny oproti webu', () => {
  const fields = [
    { type: 'text', name: 'title', label: 'Titulok' },
    { type: 'ui', name: 'kitDocumentPanel' },
    { type: 'row', fields: [{ type: 'text', name: 'slug', label: { sk: 'Adresa' } }] },
    {
      type: 'tabs',
      tabs: [
        { label: 'Obsah', fields: [{ type: 'richText', name: 'content', label: 'Text' }] },
        { name: 'meta', label: 'Meta', fields: [] },
      ],
    },
    { type: 'date', name: 'updatedAt', label: 'Upravené' },
  ]

  it('polia dát na najvyššej úrovni bez ui a systémových polí', () => {
    expect(dataFields(fields, { language: 'sk' })).toEqual([
      { name: 'title', label: 'Titulok' },
      { name: 'slug', label: 'Adresa' },
      { name: 'content', label: 'Text' },
      { name: 'meta', label: 'Meta' },
    ])
  })

  it('prázdne hodnoty a poradie kľúčov nie sú zmena', () => {
    expect(normalize({ b: 1, a: null, c: '', d: [], e: { f: '' } })).toEqual({ b: 1 })
    const list = dataFields(fields)
    expect(
      changedFields(
        list,
        { title: 'Nový', slug: 'a', content: { root: { a: 1, b: null } }, meta: { x: '' } },
        { title: 'Starý', slug: 'a', content: { root: { a: 1 } } },
      ),
    ).toEqual(['Titulok'])
  })

  it('slovenské tvary počtu', () => {
    expect(changedCount(1, defaultPublishLabels)).toBe('1 zmenené pole')
    expect(changedCount(3, defaultPublishLabels)).toBe('3 zmenené polia')
    expect(changedCount(5, defaultPublishLabels)).toBe('5 zmenených polí')
  })

  it('adresa dokumentu a odkaz na porovnanie', () => {
    expect(publicUrl('example.sk', { prefix: 'blog/' }, 'clanok')).toBe('example.sk/blog/clanok')
    expect(publicUrl('example.sk', { prefix: '' }, '')).toBe('')
    expect(publicUrl('example.sk', undefined, 'a')).toBe('')
    expect(compareHref({ adminRoute: '/admin/', collection: 'posts', id: 1, to: 9, from: 7 })).toBe(
      '/admin/collections/posts/1/versions/9?versionFrom=7',
    )
    expect(compareHref({ adminRoute: '/admin', collection: 'posts', id: 1, to: 9 })).toBe(
      '/admin/collections/posts/1/versions/9',
    )
  })
})

describe('adminKit — publish', () => {
  const drafts = { drafts: { autosave: { interval: 800 } } }
  const posts: CollectionConfig = {
    slug: 'posts',
    versions: drafts,
    fields: [
      { name: 'title', type: 'text' },
      { name: 'slug', type: 'text' },
    ],
  }
  const plain: CollectionConfig = { slug: 'plain', fields: [] }
  const own: CollectionConfig = {
    slug: 'own',
    versions: drafts,
    fields: [],
    admin: { components: { edit: { PublishButton: '/Own#Own' } } },
  }
  const base = { secret: 'x', collections: [posts, plain, own] } as Config

  it('bez options tlačidlo Payloadu ostáva', () => {
    const out = adminKit({ brand })(base) as Config
    expect(out.collections?.[0].admin?.components?.edit?.PublishButton).toBeUndefined()
  })

  it('kolekcia s draftmi dostane dialóg; bez draftov a s vlastným tlačidlom nie', () => {
    const out = adminKit({
      brand,
      publish: {
        collections: {
          posts: {
            title: 'Publikovať článok',
            url: { prefix: 'blog/' },
            checks: [{ label: 'SEO', fields: ['seo.title'] }],
          },
          plain: true,
          own: true,
        },
        labels: { confirm: 'Teraz' },
      },
    })(base) as Config
    const [outPosts, outPlain, outOwn] = out.collections ?? []
    expect(outPosts.admin?.components?.edit?.PublishButton).toEqual({
      path: '@gym-cms/admin-kit/rsc#PublishButton',
      clientProps: {
        kit: {
          title: 'Publikovať článok',
          checks: [{ label: 'SEO', fields: ['seo.title'] }],
          domain: 'example.sk',
          url: { slug: 'slug', prefix: 'blog/' },
          labels: { ...defaultPublishLabels, confirm: 'Teraz' },
        },
      },
    })
    expect(outPlain.admin?.components?.edit?.PublishButton).toBeUndefined()
    expect(outOwn.admin?.components?.edit?.PublishButton).toBe('/Own#Own')
  })
})
