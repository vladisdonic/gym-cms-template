import { describe, expect, it } from 'vitest'

import { chipsToWhere, type FilterFieldDef, whereToChips } from './filters'
import {
  activeView,
  canSaveView,
  firstSort,
  mergeViews,
  parseViewsPreference,
  type SavedView,
  statusOfView,
  viewFromQuery,
} from './views'

const fields: FilterFieldDef[] = [
  { name: '_status', label: 'Stav', kind: 'select' },
  { name: 'category', label: 'Kategória', kind: 'select' },
  { name: 'publishedAt', label: 'Dátum', kind: 'date' },
]
const ctx = { timeZone: 'Europe/Bratislava', now: new Date('2026-11-19T15:00:00Z') }
const defaults: SavedView[] = [
  { id: 'all', label: 'Všetko', filters: [] },
  { id: 'drafts', label: 'Koncepty', filters: [{ field: '_status', op: 'is', value: 'draft' }] },
  { id: 'month', label: 'Tento mesiac', filters: [{ field: 'publishedAt', op: 'this_month' }] },
]

describe('pohľady: zlúčenie a preferencia', () => {
  it('predvolené bez skrytých, potom osobné', () => {
    const own: SavedView = { id: 'x', label: 'Klub', filters: [] }
    expect(
      mergeViews(defaults, { custom: [own], hidden: ['drafts'] }).map((v) => [v.id, v.own]),
    ).toEqual([
      ['all', false],
      ['month', false],
      ['x', true],
    ])
  })

  it('poškodená preferencia → prázdna, zlé položky vypadnú', () => {
    expect(parseViewsPreference(null)).toEqual({ custom: [], hidden: [] })
    expect(
      parseViewsPreference({
        custom: [{ id: 'a', label: 'A', filters: [] }, { id: 1 }],
        hidden: ['b', 2],
      }),
    ).toEqual({ custom: [{ id: 'a', label: 'A', filters: [] }], hidden: ['b'] })
  })
})

describe('pohľady: aktívna záložka', () => {
  /** Dotaz ako v ListToolbar: where → čipy, sort → prvé pole. */
  const q = (where: unknown, sort?: unknown) => ({
    ...whereToChips(where as never, fields, ctx),
    sort: firstSort(sort),
  })

  it('zhoda čipov bez ohľadu na poradie, relatívny dátum aj cez URL', () => {
    const month = chipsToWhere([{ field: 'publishedAt', op: 'this_month' }], ctx)
    expect(activeView(defaults, q(month))?.id).toBe('month')
    expect(activeView(defaults, q({}))?.id).toBe('all')
    expect(activeView(defaults, q({ _status: { equals: 'draft' } }))?.id).toBe('drafts')
  })

  it('iné filtre → neuložený pohľad, dá sa uložiť; radenie pohľadu musí sedieť', () => {
    const where = chipsToWhere([{ field: 'category', op: 'is', value: 'klub' }], ctx)
    expect(activeView(defaults, q(where))).toBeNull()
    expect(canSaveView(null, q(where))).toBe(true)
    expect(canSaveView(activeView(defaults, q({})), q({}))).toBe(false)
    expect(canSaveView(null, q({}, 'order'))).toBe(false)
    const sorted: SavedView[] = [{ id: 's', label: 'S', filters: [], sort: '-publishedAt' }]
    expect(activeView(sorted, q({}, 'title'))).toBeNull()
    expect(activeView(sorted, q({}, ['-publishedAt']))?.id).toBe('s')
  })

  it('nový pohľad z dotazu a počty len pri stavových záložkách', () => {
    const where = chipsToWhere([{ field: 'category', op: 'is', value: 'klub' }], ctx)
    expect(viewFromQuery(' Klub ', q(where, '-publishedAt'), 'v1')).toEqual({
      id: 'v1',
      label: 'Klub',
      filters: [{ field: 'category', op: 'is', value: 'klub' }],
      sort: '-publishedAt',
    })
    expect(defaults.map(statusOfView)).toEqual(['all', 'draft', null])
  })
})
