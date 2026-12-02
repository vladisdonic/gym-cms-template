import type { CollectionConfig, Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { defaultVersionsLabels } from './labels'
import { classifyVersions, dayLabel, groupByDay, timeLabel } from './model'

const brand = { name: 'Testovací web' }

describe('zoznam verzií — druhy a značky', () => {
  const row = (id: number, status: string, autosave = false) => ({
    id,
    updatedAt: `2026-11-16T1${id}:00:00.000Z`,
    status,
    autosave,
  })

  it('koncept novší ako web = A, verzia na webe = B, najstaršia = prvá verzia', () => {
    const items = classifyVersions(
      [
        row(5, 'draft', true),
        row(4, 'published'),
        row(3, 'draft'),
        row(2, 'published'),
        row(1, 'draft'),
      ],
      true,
    )
    expect(items.map((i) => [i.id, i.kind, i.live, i.mark])).toEqual([
      [5, 'current', false, 'A'],
      [4, 'published', true, 'B'],
      [3, 'draft', false, undefined],
      [2, 'published', false, undefined],
      [1, 'created', false, undefined],
    ])
  })

  it('bez publikovanej verzie nie sú značky; orezaný zoznam nemá prvú verziu', () => {
    const items = classifyVersions([row(2, 'draft', true), row(1, 'draft', true)], false)
    expect(items.map((i) => [i.kind, i.mark])).toEqual([
      ['current', undefined],
      ['autosave', undefined],
    ])
  })

  it('najnovšia je publikovaná: žiadny aktuálny koncept', () => {
    const items = classifyVersions([row(2, 'published'), row(1, 'draft')], true)
    expect(items.map((i) => [i.kind, i.live, i.mark])).toEqual([
      ['published', true, undefined],
      ['created', false, undefined],
    ])
  })
})

describe('zoznam verzií — dni a časy', () => {
  const now = new Date('2026-11-16T12:00:00.000Z')
  const tz = 'Europe/Bratislava'

  it('Dnes, Včera, dátum a dátum s rokom', () => {
    expect(dayLabel('2026-11-16T08:00:00.000Z', now, defaultVersionsLabels, tz)).toBe('Dnes')
    expect(dayLabel('2026-11-15T23:30:00.000Z', now, defaultVersionsLabels, tz)).toBe('Dnes')
    expect(dayLabel('2026-11-15T10:00:00.000Z', now, defaultVersionsLabels, tz)).toBe('Včera')
    expect(dayLabel('2026-11-12T10:00:00.000Z', now, defaultVersionsLabels, tz)).toBe(
      '12. novembra',
    )
    expect(dayLabel('2025-11-12T10:00:00.000Z', now, defaultVersionsLabels, tz)).toBe(
      '12. novembra 2025',
    )
    expect(dayLabel('nie', now, defaultVersionsLabels, tz)).toBe('')
  })

  it('čas bez úvodnej nuly v hodinách', () => {
    expect(timeLabel('2026-11-16T08:41:00.000Z', tz)).toBe('9:41')
    expect(timeLabel('2026-11-16T13:32:00.000Z', tz)).toBe('14:32')
  })

  it('skupiny po dňoch v poradí zoznamu', () => {
    const items = [
      { updatedAt: 'a', day: 'Dnes' },
      { updatedAt: 'b', day: 'Dnes' },
      { updatedAt: 'c', day: 'Včera' },
    ]
    expect(groupByDay(items, (i) => i.day).map((g) => [g.day, g.items.length])).toEqual([
      ['Dnes', 2],
      ['Včera', 1],
    ])
  })
})

describe('adminKit — versions', () => {
  const posts: CollectionConfig = { slug: 'posts', versions: { drafts: true }, fields: [] }
  const plain: CollectionConfig = { slug: 'plain', fields: [] }
  const base = { secret: 'x', collections: [posts, plain] } as Config
  const view = (config: Config, index = 0) =>
    (config.collections?.[index].admin?.components?.views?.edit as { versions?: unknown })?.versions

  it('kolekcie s verziami dostanú zoznam kitu, ostatné nie', () => {
    const out = adminKit({ brand, versions: { timeZone: 'Europe/Bratislava' } })(base) as Config
    expect(view(out)).toEqual({
      Component: {
        path: '@gym-cms/admin-kit/rsc#VersionsView',
        serverProps: { kit: { timeZone: 'Europe/Bratislava', labels: defaultVersionsLabels } },
      },
    })
    expect(view(out, 1)).toBeUndefined()
  })

  it('`versions: false` a vlastný view projektu majú prednosť', () => {
    expect(view(adminKit({ brand, versions: false })(base) as Config)).toBeUndefined()
    const own = { Component: '/Own#Own' }
    const out = adminKit({ brand })({
      ...base,
      collections: [{ ...posts, admin: { components: { views: { edit: { versions: own } } } } }],
    } as Config) as Config
    expect(view(out)).toBe(own)
  })
})
