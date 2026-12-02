import type { Config, FieldHook } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { kitEdit } from './config'
import {
  authorId,
  displayName,
  hasAuthor,
  nextAuthor,
  parseIds,
  UPDATED_BY,
  validIds,
} from './model'

const hook = (relationTo?: string) =>
  kitEdit.updatedByField(relationTo ? { relationTo } : {}).hooks!.beforeChange![0] as FieldHook

const kit = (config: Config) => adminKit({ brand: { name: 'X' } })(config) as Config

const run = (args: { user?: unknown; previous?: unknown; value?: unknown }, relationTo?: string) =>
  hook(relationTo)({
    req: { user: args.user ?? null },
    originalDoc: args.previous === undefined ? undefined : { [UPDATED_BY]: args.previous },
    value: args.value,
  } as unknown as Parameters<FieldHook>[0])

describe('updatedBy', () => {
  it('pole je skryté, len na čítanie a klient ho nezapíše', () => {
    const field = kitEdit.updatedByField()
    expect(field).toMatchObject({
      name: 'updatedBy',
      type: 'relationship',
      relationTo: 'users',
      maxDepth: 0,
      admin: {
        hidden: true,
        readOnly: true,
        components: { Diff: expect.stringContaining('#NoDiff') },
      },
    })
    const access = field.access!
    expect(access.create!({} as never)).toBe(false)
    expect(access.update!({} as never)).toBe(false)
    expect(access.read!({ req: { user: null } } as never)).toBe(false)
    expect(access.read!({ req: { user: { id: 1 } } } as never)).toBe(true)
  })

  it('prihlásený používateľ adminu sa zapíše ako autor', () => {
    expect(run({ user: { id: 7, collection: 'users' }, previous: 3 })).toBe(7)
    expect(run({ user: { id: 7, collection: 'users' } })).toBe(7)
  })

  it('podvrhnutá hodnota z požiadavky sa ignoruje', () => {
    expect(run({ user: { id: 7, collection: 'users' }, value: 99 })).toBe(7)
    expect(run({ previous: 3, value: 99 })).toBe(3)
    expect(run({ value: 99 })).toBeNull()
  })

  it('bez používateľa alebo s API kľúčom z inej kolekcie sa autor nemení', () => {
    expect(run({ previous: 3 })).toBe(3)
    expect(run({ user: { id: 5, collection: 'payload-mcp-api-keys' }, previous: 3 })).toBe(3)
    expect(run({ user: { id: 5, collection: 'payload-mcp-api-keys' } })).toBeNull()
    expect(run({ previous: null })).toBeNull()
    expect(run({ previous: { id: 4, email: 'a@b.sk' } })).toBe(4)
  })

  it('MCP: úprava cez kľúč sa pripíše vlastníkovi kľúča (plugin dá req.user z users)', () => {
    expect(
      run({
        user: { id: 4, collection: 'users', _strategy: 'mcp-api-key' },
        previous: 3,
        value: 9,
      }),
    ).toBe(4)
  })

  it('vlastná kolekcia používateľov', () => {
    expect(run({ user: { id: 2, collection: 'admins' }, previous: 1 }, 'admins')).toBe(2)
    expect(run({ user: { id: 2, collection: 'users' }, previous: 1 }, 'admins')).toBe(1)
  })

  it('authorId a nextAuthor', () => {
    expect(authorId('')).toBeNull()
    expect(authorId({ id: 'abc' })).toBe('abc')
    expect(authorId(undefined)).toBeNull()
    expect(nextAuthor({ user: { collection: 'users' }, previous: 2, relationTo: 'users' })).toBe(2)
  })

  it('meno: name, inak e-mail pred @', () => {
    expect(displayName({ name: ' Ján Novák ', email: 'jan@example.com' })).toBe('Ján Novák')
    expect(displayName({ name: '', email: 'tréner@example.com' })).toBe('tréner')
    expect(displayName({})).toBeNull()
  })

  it('parseIds: bez prázdnych, duplicít a cudzích znakov', () => {
    expect(parseIds('1, 2,,2,x y,3')).toEqual(['1', '2', '3'])
    expect(parseIds(null)).toEqual([])
    expect(parseIds(Array.from({ length: 80 }, (_, i) => i).join(','))).toHaveLength(50)
  })

  it('validIds: číselné id len z číslic', () => {
    expect(validIds(['1', 'abc', 3, '1e3'], 'number')).toEqual([1, 3])
    expect(validIds(['a-b', 2], 'text')).toEqual(['a-b', '2'])
  })

  it('endpoint mien len pri kolekcii s poľom autora', () => {
    const base: Config = {
      collections: [{ slug: 'posts', fields: [{ name: 'title', type: 'text' }] }],
    } as Config
    const paths = (config: Config) => (config.endpoints ?? []).map((e) => e.path)
    expect(paths(kit(base))).not.toContain('/kit-authors')
    const withField = {
      collections: [{ slug: 'posts', fields: [kitEdit.updatedByField()] }],
    } as Config
    expect(hasAuthor(withField.collections![0]!.fields)).toBe(true)
    expect(paths(kit(withField))).toContain('/kit-authors')
  })
})
