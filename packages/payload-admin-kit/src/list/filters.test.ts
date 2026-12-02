import { describe, expect, it } from 'vitest'

import {
  chipsToWhere,
  type FilterChip,
  type FilterFieldDef,
  relativeRange,
  statusOfChips,
  whereToChips,
  withStatusChip,
  zonedMidnight,
} from './filters'

const TZ = 'Europe/Bratislava'
const fields: FilterFieldDef[] = [
  {
    name: 'category',
    label: 'Kategória',
    kind: 'select',
    options: [{ value: 'klub', label: 'Klub' }],
  },
  { name: '_status', label: 'Stav', kind: 'select' },
  { name: 'featured', label: 'Hlavný článok', kind: 'checkbox' },
  { name: 'trainer', label: 'Tréner', kind: 'relation', relationTo: 'trainers' },
  { name: 'publishedAt', label: 'Dátum', kind: 'date' },
  { name: 'author', label: 'Autor', kind: 'text' },
  { name: 'order', label: 'Poradie', kind: 'number' },
]
// 19. 11. 2026 (štvrtok) popoludní v Bratislave
const ctx = { timeZone: TZ, now: new Date('2026-11-19T15:00:00Z') }

/** Ako Payload: where cez URL (qs) → hodnoty ako text. */
const viaUrl = (where: unknown) =>
  JSON.parse(
    JSON.stringify(where, (_k, v) =>
      typeof v === 'number' || typeof v === 'boolean' ? String(v) : v,
    ),
  )

describe('filtre: čipy ↔ where', () => {
  const all: FilterChip[] = [
    { field: 'category', op: 'is', value: 'klub' },
    { field: 'category', op: 'is_not', value: 'zapasy' },
    { field: 'featured', op: 'true' },
    { field: 'featured', op: 'false' },
    { field: 'trainer', op: 'is', value: '3' },
    { field: 'trainer', op: 'empty' },
    { field: 'publishedAt', op: 'this_month' },
    { field: 'publishedAt', op: 'this_week' },
    { field: 'publishedAt', op: 'before', value: '2026-10-25' },
    { field: 'publishedAt', op: 'after', value: '2026-03-28' },
    { field: 'author', op: 'contains', value: 'Vlado' },
    { field: 'order', op: 'lt', value: '5' },
  ]

  it('každý operátor prejde tam a späť, aj cez URL (hodnoty ako text)', () => {
    const where = chipsToWhere(all, ctx)
    expect(whereToChips(where, fields, ctx)).toEqual({ chips: all, custom: false })
    expect(whereToChips(viaUrl(where), fields, ctx)).toEqual({ chips: all, custom: false })
  })

  it('ploché podmienky v tvare panela Payloadu; „nie je“ cez not_equals (adaptér pridá NULL)', () => {
    expect(chipsToWhere([{ field: 'category', op: 'is_not', value: 'klub' }], ctx)).toEqual({
      or: [{ and: [{ category: { not_equals: 'klub' } }] }],
    })
    expect(chipsToWhere([{ field: 'featured', op: 'false' }], ctx)).toEqual({
      or: [{ and: [{ featured: { not_equals: true } }] }],
    })
    expect(chipsToWhere([{ field: 'publishedAt', op: 'this_month' }], ctx)).toEqual({
      or: [
        {
          and: [
            { publishedAt: { greater_than_equal: '2026-10-31T23:00:00.000Z' } },
            { publishedAt: { less_than: '2026-11-30T23:00:00.000Z' } },
          ],
        },
      ],
    })
  })

  it('staršie tvary: dva operátory v jednej podmienke, or s exists', () => {
    expect(
      whereToChips(
        {
          publishedAt: {
            greater_than_equal: '2026-10-31T23:00:00.000Z',
            less_than: '2026-11-30T23:00:00.000Z',
          },
        },
        fields,
        ctx,
      ),
    ).toEqual({ chips: [{ field: 'publishedAt', op: 'this_month' }], custom: false })
  })

  it('neúplný čip sa vynechá; bez čipov prázdny where', () => {
    expect(chipsToWhere([{ field: 'author', op: 'contains', value: '' }], ctx)).toEqual({})
    expect(chipsToWhere([], ctx)).toEqual({})
  })

  it('tvar panela Filtre Payloadu (or → and) a jednoduchý objekt z odkazov', () => {
    expect(
      whereToChips(
        { or: [{ and: [{ category: { equals: 'klub' } }, { _status: { equals: 'draft' } }] }] },
        fields,
        ctx,
      ),
    ).toEqual({
      chips: [
        { field: 'category', op: 'is', value: 'klub' },
        { field: '_status', op: 'is', value: 'draft' },
      ],
      custom: false,
    })
    expect(whereToChips({ _status: { equals: 'draft' } }, fields, ctx).chips).toEqual([
      { field: '_status', op: 'is', value: 'draft' },
    ])
    expect(whereToChips({ featured: { not_equals: 'true' } }, fields, ctx).chips).toEqual([
      { field: 'featured', op: 'false' },
    ])
  })

  it('čo sa nedá rozložiť, je „Vlastný filter“', () => {
    expect(
      whereToChips(
        { or: [{ category: { equals: 'a' } }, { category: { equals: 'b' } }] },
        fields,
        ctx,
      ),
    ).toEqual({ chips: [], custom: true })
    expect(whereToChips({ neznáme: { equals: 1 } }, fields, ctx).custom).toBe(true)
    expect(whereToChips({ category: { in: ['a', 'b'] } }, fields, ctx).custom).toBe(true)
    // rozsah, ktorý nie je tento mesiac ani týždeň → dva čipy (po / pred)
    expect(
      whereToChips(
        {
          publishedAt: {
            greater_than_equal: '2025-12-31T23:00:00.000Z',
            less_than: '2026-01-31T23:00:00.000Z',
          },
        },
        fields,
        ctx,
      ).chips,
    ).toEqual([
      { field: 'publishedAt', op: 'after', value: '2025-12-31' },
      { field: 'publishedAt', op: 'before', value: '2026-02-01' },
    ])
    expect(
      whereToChips({ and: [{ or: [{ category: { equals: 'a' } }] }] }, fields, ctx).custom,
    ).toBe(true)
  })
})

describe('filtre: dni v pásme klubu', () => {
  it('polnoc v Bratislave v zime aj v lete (zmena času)', () => {
    expect(zonedMidnight('2026-11-19', TZ)).toBe('2026-11-18T23:00:00.000Z')
    expect(zonedMidnight('2026-07-01', TZ)).toBe('2026-06-30T22:00:00.000Z')
    expect(zonedMidnight('2026-03-29', TZ)).toBe('2026-03-28T23:00:00.000Z')
    expect(zonedMidnight('2026-10-25', TZ)).toBe('2026-10-24T22:00:00.000Z')
  })

  it('tento mesiac a týždeň (pondelok – nedeľa), aj na prelome mesiaca', () => {
    expect(relativeRange('this_month', ctx)).toEqual({
      from: '2026-10-31T23:00:00.000Z',
      to: '2026-11-30T23:00:00.000Z',
    })
    expect(relativeRange('this_week', ctx)).toEqual({
      from: '2026-11-15T23:00:00.000Z',
      to: '2026-11-22T23:00:00.000Z',
    })
    // 31. 10. 2026 23:30 v Bratislave = ešte október (UTC už 22:30 31. 10.)
    expect(
      relativeRange('this_month', { timeZone: TZ, now: new Date('2026-10-31T22:30:00Z') }),
    ).toEqual({
      from: '2026-09-30T22:00:00.000Z',
      to: '2026-10-31T23:00:00.000Z',
    })
  })

  it('všetky tri uložené tvary dňa padnú do rozsahu „tento mesiac“', () => {
    const { from, to } = relativeRange('this_month', ctx)
    for (const stored of [
      '2026-11-01T12:00:00.000Z', // formulár (dayOnly)
      '2026-11-01T10:00:00.000Z', // seed
      '2026-10-31T23:00:00.000Z', // polnoc v Bratislave
    ]) {
      expect(stored >= from && stored < to).toBe(true)
    }
    expect('2026-10-31T12:00:00.000Z' < from).toBe(true)
  })

  it('pred / po dni: polotvorené hranice', () => {
    expect(
      chipsToWhere([{ field: 'publishedAt', op: 'before', value: '2026-11-01' }], ctx),
    ).toEqual({ or: [{ and: [{ publishedAt: { less_than: '2026-10-31T23:00:00.000Z' } }] }] })
    expect(chipsToWhere([{ field: 'publishedAt', op: 'after', value: '2026-10-31' }], ctx)).toEqual(
      { or: [{ and: [{ publishedAt: { greater_than_equal: '2026-10-31T23:00:00.000Z' } }] }] },
    )
  })
})

describe('filter stavu nad ostatnými čipmi', () => {
  it('mení len _status, kategória ostane', () => {
    const where = chipsToWhere([{ field: 'category', op: 'is', value: 'klub' }], ctx)
    const drafts = withStatusChip(where, 'draft', fields, ctx)
    expect(whereToChips(drafts, fields, ctx).chips).toEqual([
      { field: 'category', op: 'is', value: 'klub' },
      { field: '_status', op: 'is', value: 'draft' },
    ])
    expect(whereToChips(withStatusChip(drafts, 'all', fields, ctx), fields, ctx).chips).toEqual([
      { field: 'category', op: 'is', value: 'klub' },
    ])
  })
})

describe('stav z čipov', () => {
  it('bez čipu stavu = všetky, „je“ = hodnota, iné = žiadny', () => {
    expect(statusOfChips([{ field: 'category', op: 'is', value: 'klub' }])).toBe('all')
    expect(statusOfChips([{ field: '_status', op: 'is', value: 'draft' }])).toBe('draft')
    expect(statusOfChips([{ field: '_status', op: 'is_not', value: 'draft' }])).toBeNull()
  })
})
