import type { CollectionConfig, Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { emptyKind, hasConditions } from './model'
import { withEmpty } from './plugin'

describe('prázdne stavy — ktorý ukázať', () => {
  it('prázdna kolekcia len bez hľadania a filtra', () => {
    expect(emptyKind({ totalDocs: 0, docs: 0 })).toBe('empty')
    expect(emptyKind({ totalDocs: 0, docs: 0, search: '  ', where: {} })).toBe('empty')
  })

  it('žiadne výsledky pri hľadaní alebo filtri', () => {
    expect(emptyKind({ totalDocs: 0, docs: 0, search: 'xyz' })).toBe('noResults')
    expect(emptyKind({ totalDocs: 0, docs: 0, where: { _status: { equals: 'draft' } } })).toBe(
      'noResults',
    )
  })

  it('filter Payloadu bez podmienky s hodnotou sa nepočíta (po odstránení posledného riadku)', () => {
    expect(hasConditions({ or: [] })).toBe(false)
    expect(hasConditions({ or: [{ and: [] }] })).toBe(false)
    expect(hasConditions({ or: [{ and: [{ name: { equals: undefined } }] }] })).toBe(false)
    expect(hasConditions({ or: [{ and: [{ name: { like: '' } }] }] })).toBe(false)
    expect(hasConditions({ or: [{ and: [{ name: { like: 'Ján' } }] }] })).toBe(true)
    expect(hasConditions({ photo: { exists: false } })).toBe(true)
    expect(emptyKind({ totalDocs: 0, docs: 0, where: { or: [] } })).toBe('empty')
  })

  it('nič, keď sú záznamy, stránka je za koncom alebo dáta ešte nie sú', () => {
    expect(emptyKind({ totalDocs: 4, docs: 4 })).toBeNull()
    expect(emptyKind({ totalDocs: 12, docs: 0 })).toBeNull()
    expect(emptyKind({ totalDocs: undefined, docs: undefined })).toBeNull()
  })
})

describe('withEmpty', () => {
  const trainers: CollectionConfig = {
    slug: 'trainers',
    fields: [],
    admin: { components: { afterListTable: ['/Own#Own'] } },
  }
  const users: CollectionConfig = { slug: 'users', auth: true, fields: [] }
  const keys: CollectionConfig = { slug: 'payload-mcp-api-keys', fields: [] }
  const config = { collections: [trainers, users, keys] } as Config

  it('EmptyState na koniec afterListTable; texty kolekcie z options; payload-* bez neho, auth kolekcie áno', () => {
    const out = withEmpty(config, {
      collections: {
        trainers: { title: 'Zatiaľ tu nie sú žiadni tréneri', create: 'Nový tréner' },
      },
    })
    const slots = out.collections![0].admin?.components?.afterListTable ?? []
    expect(slots[0]).toBe('/Own#Own')
    expect(slots[1]).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#EmptyState',
      clientProps: {
        kit: {
          collection: { title: 'Zatiaľ tu nie sú žiadni tréneri', create: 'Nový tréner' },
          labels: { emptyTitle: 'Zatiaľ tu nič nie je', clearFilter: 'Zrušiť filter' },
        },
      },
    })
    expect(out.collections![1].admin?.components?.afterListTable).toHaveLength(1)
    expect(out.collections![2]).toBe(keys)
    expect(withEmpty(config, false)).toBe(config)
  })

  it('adminKit: predvolene zapnuté, `empty: false` vypne', () => {
    const on = adminKit({ brand: { name: 'Klub' } })(config) as Config
    expect(on.collections![0].admin?.components?.afterListTable).toHaveLength(2)
    const off = adminKit({ brand: { name: 'Klub' }, empty: false })(config) as Config
    expect(off.collections![0].admin?.components?.afterListTable).toEqual(['/Own#Own'])
  })
})
