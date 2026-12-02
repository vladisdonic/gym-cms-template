import type { CollectionConfig, Config, GlobalConfig } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { buildCrumbs, descriptionText, hasDocHeader, HEADING_FIELD } from './model'
import { withDocHeader } from './plugin'

const brand = { name: 'Gym Starter', domain: 'example.com' }

describe('hlavička dokumentu — model', () => {
  it('drobčeky: posledná položka je aktuálna bez odkazu, prázdne vypadnú', () => {
    expect(
      buildCrumbs([
        { label: 'Tréneri', url: '/admin/collections/trainers' },
        { label: '  ', url: '/x' },
        { label: 'Ing. Ján Manažér', url: '/admin/collections/trainers/1' },
      ]),
    ).toEqual([
      { label: 'Tréneri', href: '/admin/collections/trainers', current: false },
      { label: 'Ing. Ján Manažér', href: undefined, current: true },
    ])
  })

  it('drobčeky: skrytá kolekcia (bez url) ostane textom, prázdny zoznam je prázdny', () => {
    expect(buildCrumbs([{ label: 'Skryté' }, { label: 'Názov' }])[0]).toEqual({
      label: 'Skryté',
      href: undefined,
      current: false,
    })
    expect(buildCrumbs([])).toEqual([])
  })

  it('interné kolekcie Payloadu a výnimky hlavičku nemajú', () => {
    expect(hasDocHeader('trainers')).toBe(true)
    expect(hasDocHeader('payload-mcp-api-keys')).toBe(false)
    expect(hasDocHeader('media', ['media'])).toBe(false)
  })

  it('popis: reťazec, preklady podľa jazyka, inak nič', () => {
    expect(descriptionText(' Zoznam trénerov ', { language: 'sk' })).toBe('Zoznam trénerov')
    expect(descriptionText('   ', { language: 'sk' })).toBeUndefined()
    expect(descriptionText({ en: 'Trainers', sk: 'Tréneri' }, { language: 'sk' })).toBe('Tréneri')
    expect(descriptionText({ en: 'Trainers' }, { language: 'sk' })).toBe('Trainers')
    expect(descriptionText(() => 'x', { language: 'sk' })).toBeUndefined()
  })
})

describe('withDocHeader', () => {
  const trainers: CollectionConfig = {
    slug: 'trainers',
    fields: [{ name: 'name', type: 'text' }],
    admin: { components: { edit: { beforeDocumentControls: ['/Own#Own'] } } },
  }
  const posts: CollectionConfig = { slug: 'posts', fields: [] }
  const users: CollectionConfig = { slug: 'users', auth: true, fields: [] }
  const keys: CollectionConfig = { slug: 'payload-mcp-api-keys', fields: [] }
  const shown: CollectionConfig = { slug: 'media', fields: [], admin: { hideAPIURL: false } }
  const config = { collections: [trainers, posts, users, keys, shown] } as Config
  const bySlug = (c: Config, slug: string) => c.collections!.find((x) => x.slug === slug)!

  it('DocHeader je prvý v beforeDocumentControls, karta API skrytá, ak ju projekt nenastavil', () => {
    const out = withDocHeader(config, {}, brand, ['posts'])
    const slots = bySlug(out, 'trainers').admin?.components?.edit?.beforeDocumentControls
    expect(slots?.[0]).toMatchObject({ path: '@gym-cms/admin-kit/rsc#DocHeader' })
    expect(slots?.[1]).toBe('/Own#Own')
    expect(bySlug(out, 'trainers').admin?.hideAPIURL).toBe(true)
    expect(bySlug(out, 'media').admin?.hideAPIURL).toBe(false)
  })

  it('nadpis ako prvé pole, okrem kolekcií s režimom písania', () => {
    const out = withDocHeader(config, {}, brand, ['posts'])
    expect(bySlug(out, 'trainers').fields[0]).toMatchObject({ name: HEADING_FIELD, type: 'ui' })
    expect(bySlug(out, 'trainers').fields[1]).toMatchObject({ name: 'name' })
    expect(bySlug(out, 'posts').fields).toEqual([])
    expect(bySlug(out, 'posts').admin?.components?.edit?.beforeDocumentControls).toHaveLength(1)
  })

  it('kolekcie s prihlasovaním a interné kolekcie ostávajú Payloadu; false vypne', () => {
    const out = withDocHeader(config, {}, brand)
    expect(bySlug(out, 'users')).toBe(users)
    expect(bySlug(out, 'payload-mcp-api-keys')).toBe(keys)
    expect(withDocHeader(config, false, brand)).toBe(config)
  })

  it('adminKit: texty z options, článok s režimom písania bez nadpisu kitu', () => {
    const out = adminKit({
      brand,
      docHeader: { labels: { home: 'Domov' } },
      edit: { writing: { posts: true } },
    })(config) as Config
    const slot = bySlug(out, 'trainers').admin?.components?.edit?.beforeDocumentControls?.[0]
    expect(slot).toMatchObject({
      clientProps: { kit: { labels: { home: 'Domov', breadcrumbs: 'Omrvinky' }, brand } },
    })
    expect(bySlug(out, 'posts').fields.some((f) => 'name' in f && f.name === HEADING_FIELD)).toBe(
      false,
    )
  })
})

describe('withDocHeader — poradie polí', () => {
  it('nadpis za poľami bočného panela, pred prvým poľom hlavného stĺpca', () => {
    const c: CollectionConfig = {
      slug: 'trainers',
      fields: [
        { name: 'kitDocumentPanel', type: 'ui', admin: { position: 'sidebar' } },
        { name: 'name', type: 'text' },
      ],
    }
    const out = withDocHeader({ collections: [c] } as Config, {}, brand)
    expect(out.collections![0].fields.map((f) => ('name' in f ? f.name : ''))).toEqual([
      'kitDocumentPanel',
      HEADING_FIELD,
      'name',
    ])
  })
})

describe('withDocHeader — globaly', () => {
  it('global: DocHeader v elements, nadpis ako prvé pole, bez karty API; výnimky ostávajú', () => {
    const pricing: GlobalConfig = {
      slug: 'pricing',
      fields: [{ name: 'title', type: 'text' }],
      admin: { components: { elements: { beforeDocumentControls: ['/Own#Own'] } } },
    }
    const site: GlobalConfig = { slug: 'site', fields: [] }
    const out = withDocHeader({ globals: [pricing, site] } as Config, { exclude: ['site'] }, brand)
    const g = out.globals![0]
    expect(g.admin?.components?.elements?.beforeDocumentControls?.[0]).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#DocHeader',
    })
    expect(g.admin?.components?.elements?.beforeDocumentControls?.[1]).toBe('/Own#Own')
    expect(g.admin?.hideAPIURL).toBe(true)
    expect(g.fields.map((f) => ('name' in f ? f.name : ''))).toEqual([HEADING_FIELD, 'title'])
    expect(out.globals![1]).toBe(site)
  })
})
