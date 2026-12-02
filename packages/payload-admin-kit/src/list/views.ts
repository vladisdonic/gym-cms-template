/**
 * Uložené pohľady ako záložky nad zoznamom bez Reactu: predvolené z configu
 * a osobné z Payload preferences (\`kit-list-views:<slug>\`, per používateľ, bez schémy).
 * Pohľad je čipy filtra (aj relatívne, napr. „tento mesiac“), radenie a zobrazenie.
 */
import type { FilterChip } from './filters'
import { type StatusFilter, statusOfChips } from './filters'
import type { ListView } from './types'

export type SavedView = {
  id: string
  label: string
  filters: FilterChip[]
  sort?: string
  view?: ListView
}

/** Osobné pohľady používateľa a skryté predvolené. */
export type ViewsPreference = { custom: SavedView[]; hidden: string[] }

export const viewsPreferenceKey = (slug: string) => `kit-list-views-${slug}`

export const emptyViewsPreference: ViewsPreference = { custom: [], hidden: [] }

/** Preferencia zo servera (čokoľvek) → bezpečný tvar. */
export const parseViewsPreference = (value: unknown): ViewsPreference => {
  if (!value || typeof value !== 'object') return emptyViewsPreference
  const raw = value as { custom?: unknown; hidden?: unknown }
  const custom = Array.isArray(raw.custom)
    ? raw.custom.filter(
        (v): v is SavedView =>
          Boolean(v) &&
          typeof v === 'object' &&
          typeof (v as SavedView).id === 'string' &&
          typeof (v as SavedView).label === 'string' &&
          Array.isArray((v as SavedView).filters),
      )
    : []
  const hidden = Array.isArray(raw.hidden)
    ? raw.hidden.filter((h): h is string => typeof h === 'string')
    : []
  return { custom, hidden }
}

export type ShownView = SavedView & { own: boolean }

/** Záložky: predvolené bez skrytých, potom osobné. */
export const mergeViews = (defaults: SavedView[], pref: ViewsPreference): ShownView[] => [
  ...defaults.filter((v) => !pref.hidden.includes(v.id)).map((v) => ({ ...v, own: false })),
  ...pref.custom.map((v) => ({ ...v, own: true })),
]

const sameChips = (a: FilterChip[], b: FilterChip[]) => {
  const key = (c: FilterChip) => `${c.field}|${c.op}|${c.value ?? ''}`
  const ka = a.map(key).sort()
  const kb = b.map(key).sort()
  return ka.length === kb.length && ka.every((k, i) => k === kb[i])
}

/** Prvé pole radenia (`sort` z dotazu zoznamu je text alebo pole). */
export const firstSort = (sort: unknown): string | undefined =>
  typeof sort === 'string' && sort !== ''
    ? sort
    : Array.isArray(sort) && typeof sort[0] === 'string'
      ? sort[0]
      : undefined

/** Aktuálny dotaz zoznamu rozložený na čipy (`whereToChips`) a radenie. */
export type ParsedQuery = { chips: FilterChip[]; custom: boolean; sort?: string }

/**
 * Aktívna záložka: čipy aktuálneho `where` sa zhodujú s pohľadom (poradie nerozhoduje)
 * a radenie tiež, ak ho pohľad určuje. `null` = neuložený pohľad.
 */
export const activeView = (views: SavedView[], query: ParsedQuery): SavedView | null =>
  query.custom
    ? null
    : (views.find(
        (v) => sameChips(v.filters, query.chips) && (v.sort === undefined || v.sort === query.sort),
      ) ?? null)

/**
 * Je čo uložiť? Filtre, ktoré nezodpovedajú žiadnej záložke. Samotné radenie nie — URL nesie
 * aj predvolené radenie kolekcie a tlačidlo by svietilo stále.
 */
export const canSaveView = (active: SavedView | null, query: ParsedQuery): boolean =>
  !active && !query.custom && query.chips.length > 0

/** Nový osobný pohľad z aktuálneho dotazu. */
export const viewFromQuery = (label: string, query: ParsedQuery, id: string): SavedView => ({
  id,
  label: label.trim(),
  filters: query.chips,
  ...(query.sort ? { sort: query.sort } : {}),
})

/** Pohľad so stavovým filtrom (počty pri záložkách „Všetky“ / „Publikované“ / „Koncepty“). */
export const statusOfView = (view: SavedView): StatusFilter | null =>
  view.filters.every((c) => c.field === '_status') ? statusOfChips(view.filters) : null
