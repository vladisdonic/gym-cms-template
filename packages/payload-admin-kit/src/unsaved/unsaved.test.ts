import type { CollectionConfig, Config, GlobalConfig } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { defaultUnsavedLabels as labels } from './labels'
import { hasAutosave, relativeTime, tickInterval } from './model'
import { withUnsaved } from './plugin'

const S = 1000
const MIN = 60 * S
const H = 60 * MIN

describe('stav uloženia — relatívny čas', () => {
  const now = Date.UTC(2026, 10, 19, 12, 0, 0)

  it('sekundy, minúty a hodiny na hraniciach', () => {
    expect(relativeTime(now, now - 3 * S, labels)).toBe('pred 3 s')
    expect(relativeTime(now, now - 59 * S, labels)).toBe('pred 59 s')
    expect(relativeTime(now, now - 60 * S, labels)).toBe('pred 1 min')
    expect(relativeTime(now, now - 59 * MIN, labels)).toBe('pred 59 min')
    expect(relativeTime(now, now - 60 * MIN, labels)).toBe('pred 1 h')
    expect(relativeTime(now, now - 23 * H - 59 * MIN, labels)).toBe('pred 23 h')
  })

  it('od 24 h nič (volajúci ukáže dátum), budúcnosť ako teraz', () => {
    expect(relativeTime(now, now - 24 * H, labels)).toBeUndefined()
    expect(relativeTime(now, now + 5 * S, labels)).toBe('pred 0 s')
  })

  it('prepočet do minúty každých 10 s, potom raz za minútu, od 24 h nie', () => {
    expect(tickInterval(now, now - 30 * S)).toBe(10 * S)
    expect(tickInterval(now, now - 2 * MIN)).toBe(MIN)
    expect(tickInterval(now, now - 25 * H)).toBeNull()
  })

  it('autosave len pri konceptoch s autosave', () => {
    expect(hasAutosave({ versions: { drafts: { autosave: { interval: 800 } } } })).toBe(true)
    expect(hasAutosave({ versions: { drafts: true } })).toBe(false)
    expect(hasAutosave({ versions: true })).toBe(false)
    expect(hasAutosave({ slug: 'trainers' })).toBe(false)
    expect(hasAutosave(undefined)).toBe(false)
  })
})

describe('withUnsaved', () => {
  const header = { path: '@gym-cms/admin-kit/rsc#DocHeader' }
  const trainers: CollectionConfig = {
    slug: 'trainers',
    fields: [],
    admin: { components: { edit: { beforeDocumentControls: [header, '/Own#Own'] } } },
  }
  const users: CollectionConfig = { slug: 'users', auth: true, fields: [] }
  const keys: CollectionConfig = { slug: 'payload-mcp-api-keys', fields: [] }
  const pricing: GlobalConfig = { slug: 'pricing', fields: [] }
  const config = { collections: [trainers, users, keys], globals: [pricing] } as Config
  const paths = (list: unknown[] | undefined) =>
    (list ?? []).map((c) => (typeof c === 'string' ? c : (c as { path: string }).path))

  const tail = ['@gym-cms/admin-kit/rsc#SaveState', '@gym-cms/admin-kit/rsc#UnsavedBar']

  it('stav uloženia a lišta na koniec slotov kolekcií aj globalov; payload-* bez nich', () => {
    const out = withUnsaved(config)
    expect(paths(out.collections![0].admin?.components?.edit?.beforeDocumentControls)).toEqual([
      '@gym-cms/admin-kit/rsc#DocHeader',
      '/Own#Own',
      ...tail,
    ])
    expect(paths(out.collections![1].admin?.components?.edit?.beforeDocumentControls)).toEqual(tail)
    expect(out.collections![2]).toBe(keys)
    expect(paths(out.globals![0].admin?.components?.elements?.beforeDocumentControls)).toEqual(tail)
    expect(withUnsaved(config, false)).toBe(config)
  })

  it('adminKit: global má hlavičku na začiatku, stav uloženia a lištu na konci', () => {
    const out = adminKit({
      brand: { name: 'Klub' },
      unsaved: { labels: { discard: 'Zrušiť zmeny' } },
    })(config) as Config
    const slots = out.globals![0].admin?.components?.elements?.beforeDocumentControls ?? []
    expect(paths(slots)[0]).toBe('@gym-cms/admin-kit/rsc#DocHeader')
    expect(paths(slots).slice(-2)).toEqual(tail)
    expect(slots.at(-1)).toMatchObject({
      clientProps: { kit: { labels: { discard: 'Zrušiť zmeny', save: 'Uložiť' } } },
    })
  })
})
