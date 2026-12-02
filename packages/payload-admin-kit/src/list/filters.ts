/**
 * Filtre zoznamu ako čipy bez Reactu a Payloadu: čip „pole · operátor ·
 * hodnota“ ↔ `where` Payloadu oboma smermi. Čipy sa spájajú cez AND a zapisujú sa v tvare,
 * ktorý píše aj panel Filtre Payloadu: `{ or: [{ and: [...] }] }` s plochými podmienkami (jedno
 * pole, jeden operátor). Iný tvar (napr. dva operátory v jednej podmienke) zhodí skrytý
 * WhereBuilder Payloadu, ktorý sa v zozname vykresľuje stále. „Nie je“ a „nie“ zahŕňajú aj
 * prázdne hodnoty: adaptér Payloadu pri `not_equals` sám pridá `OR IS NULL`. Dátumy sú
 * polotvorené rozsahy na hraniciach dní v pásme klubu (dve podmienky), takže sedia všetky tri
 * uložené tvary (12:00 UTC z formulára, 10:00 UTC, polnoc v Bratislave).
 */
import type { Where } from 'payload'

import { DAY_RE, dayOf } from '../cells/edit/model'

export type FilterKind = 'select' | 'checkbox' | 'relation' | 'date' | 'text' | 'number'

export type FilterFieldDef = {
  name: string
  label: string
  kind: FilterKind
  options?: Array<{ value: string; label: string }>
  relationTo?: string
  titleField?: string
}

export type FilterOp =
  | 'is'
  | 'is_not'
  | 'empty'
  | 'true'
  | 'false'
  | 'before'
  | 'after'
  | 'this_month'
  | 'this_week'
  | 'contains'
  | 'eq'
  | 'lt'
  | 'gt'

export type FilterChip = { field: string; op: FilterOp; value?: string }

export const OPS: Record<FilterKind, FilterOp[]> = {
  select: ['is', 'is_not'],
  checkbox: ['true', 'false'],
  relation: ['is', 'is_not', 'empty'],
  date: ['this_month', 'this_week', 'before', 'after'],
  text: ['contains'],
  number: ['eq', 'lt', 'gt'],
}

/** Operátor bez hodnoty (čip sa dá použiť hneď po výbere). */
export const opNeedsValue = (op: FilterOp): boolean =>
  !['empty', 'true', 'false', 'this_month', 'this_week'].includes(op)

export type FilterContext = { timeZone?: string; now: Date }

// ---------- dni v časovom pásme ----------

const partsIn = (date: Date, timeZone?: string) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return {
    y: get('year'),
    m: get('month'),
    d: get('day'),
    h: get('hour'),
    min: get('minute'),
    s: get('second'),
  }
}

/** Deň „YYYY-MM-DD“ okamihu v pásme (ten istý výpočet ako bunky dátumu, `dayOf`). */
export const zonedDayOf = (date: Date, timeZone?: string): string => dayOf(date, timeZone) ?? ''

/** Okamih polnoci dňa v pásme (ISO). Posun pásma sa dorovná dvakrát (letný čas). */
export const zonedMidnight = (day: string, timeZone?: string): string => {
  const [y, m, d] = day.split('-').map(Number)
  const target = Date.UTC(y, m - 1, d)
  let guess = target
  for (let i = 0; i < 2; i++) {
    const p = partsIn(new Date(guess), timeZone)
    const shown = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s)
    guess += target - shown
  }
  return new Date(guess).toISOString()
}

export const addDaysTo = (day: string, days: number): string => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** Rozsah [od, do) „tento mesiac“ / „tento týždeň“ (pondelok) v pásme. */
export const relativeRange = (
  op: 'this_month' | 'this_week',
  { timeZone, now }: FilterContext,
): { from: string; to: string } => {
  const today = zonedDayOf(now, timeZone)
  if (op === 'this_month') {
    const [y, m] = today.split('-').map(Number)
    const first = `${y}-${String(m).padStart(2, '0')}-01`
    const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
    return { from: zonedMidnight(first, timeZone), to: zonedMidnight(next, timeZone) }
  }
  const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7 // pondelok = 0
  const monday = addDaysTo(today, -weekday)
  return {
    from: zonedMidnight(monday, timeZone),
    to: zonedMidnight(addDaysTo(monday, 7), timeZone),
  }
}

// ---------- čip → where ----------

type Condition = Record<string, Record<string, unknown>>

const cond = (field: string, op: string, value: unknown): Condition => ({
  [field]: { [op]: value },
})

/** Ploché podmienky jedného čipu; prázdne = neúplný čip (chýba hodnota). */
export const chipConditions = (chip: FilterChip, ctx: FilterContext): Condition[] => {
  const { field, op, value } = chip
  if (opNeedsValue(op) && (value === undefined || value === '')) return []
  switch (op) {
    case 'is':
      return [cond(field, 'equals', value)]
    case 'is_not':
      return [cond(field, 'not_equals', value)]
    case 'empty':
      return [cond(field, 'exists', false)]
    case 'true':
      return [cond(field, 'equals', true)]
    case 'false':
      return [cond(field, 'not_equals', true)]
    case 'before':
      return DAY_RE.test(value ?? '')
        ? [cond(field, 'less_than', zonedMidnight(value as string, ctx.timeZone))]
        : []
    case 'after':
      return DAY_RE.test(value ?? '')
        ? [
            cond(
              field,
              'greater_than_equal',
              zonedMidnight(addDaysTo(value as string, 1), ctx.timeZone),
            ),
          ]
        : []
    case 'this_month':
    case 'this_week': {
      const { from, to } = relativeRange(op, ctx)
      return [cond(field, 'greater_than_equal', from), cond(field, 'less_than', to)]
    }
    case 'contains':
      return [cond(field, 'contains', value)]
    case 'eq':
    case 'lt':
    case 'gt': {
      const n = Number(value)
      if (!Number.isFinite(n)) return []
      return [cond(field, op === 'eq' ? 'equals' : op === 'lt' ? 'less_than' : 'greater_than', n)]
    }
  }
}

/** Čipy → `where` v tvare panela Filtre Payloadu. Bez čipov prázdny objekt. */
export const chipsToWhere = (chips: FilterChip[], ctx: FilterContext): Where => {
  const conditions = chips.flatMap((c) => chipConditions(c, ctx))
  return conditions.length === 0 ? {} : { or: [{ and: conditions }] }
}

// ---------- where → čipy ----------

const isObject = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v)

/** Hodnoty z URL prídu ako text (`'true'`, `'12'`). */
const isTrue = (v: unknown) => v === true || v === 'true'
const isFalse = (v: unknown) => v === false || v === 'false'
const asText = (v: unknown): string | undefined =>
  typeof v === 'string' || typeof v === 'number' ? String(v) : undefined

const sameInstant = (a: unknown, b: string) =>
  typeof a === 'string' && new Date(a).getTime() === new Date(b).getTime()

/** Jedna podmienka (pole + jeden operátor); dátumová si nesie aj okamih pre spájanie rozsahov. */
type Atom = { chip: FilterChip; iso?: string }

const parseAtom = (
  field: string,
  operator: string,
  raw: unknown,
  def: FilterFieldDef,
  ctx: FilterContext,
): Atom | null => {
  const text = asText(raw)
  switch (def.kind) {
    case 'checkbox':
      if (operator === 'equals' && isTrue(raw)) return { chip: { field, op: 'true' } }
      if (operator === 'equals' && isFalse(raw)) return { chip: { field, op: 'false' } }
      if (operator === 'not_equals' && isTrue(raw)) return { chip: { field, op: 'false' } }
      return null
    case 'select':
    case 'relation':
      if (operator === 'equals' && text !== undefined)
        return { chip: { field, op: 'is', value: text } }
      if (operator === 'not_equals' && text !== undefined) {
        return { chip: { field, op: 'is_not', value: text } }
      }
      if (def.kind === 'relation' && operator === 'exists' && isFalse(raw)) {
        return { chip: { field, op: 'empty' } }
      }
      return null
    case 'date': {
      if (typeof raw !== 'string' || Number.isNaN(new Date(raw).getTime())) return null
      const day = zonedDayOf(new Date(raw), ctx.timeZone)
      if (!sameInstant(raw, zonedMidnight(day, ctx.timeZone))) return null
      if (operator === 'less_than') return { chip: { field, op: 'before', value: day }, iso: raw }
      if (operator === 'greater_than_equal') {
        return { chip: { field, op: 'after', value: addDaysTo(day, -1) }, iso: raw }
      }
      return null
    }
    case 'text':
      return (operator === 'contains' || operator === 'like') && text !== undefined
        ? { chip: { field, op: 'contains', value: text } }
        : null
    case 'number': {
      const map: Record<string, FilterOp> = { equals: 'eq', less_than: 'lt', greater_than: 'gt' }
      return map[operator] && text !== undefined
        ? { chip: { field, op: map[operator], value: text } }
        : null
    }
  }
}

/** „po“ + „pred“ na tom istom poli, ktoré tvoria tento mesiac / týždeň → jeden čip. */
const mergeRanges = (atoms: Atom[], ctx: FilterContext): FilterChip[] => {
  const used = new Set<number>()
  const chips: FilterChip[] = []
  atoms.forEach((atom, i) => {
    if (used.has(i)) return
    if (atom.chip.op === 'after' && atom.iso) {
      for (const op of ['this_month', 'this_week'] as const) {
        const { from, to } = relativeRange(op, ctx)
        if (!sameInstant(atom.iso, from)) continue
        const j = atoms.findIndex(
          (other, k) =>
            !used.has(k) &&
            k !== i &&
            other.chip.field === atom.chip.field &&
            other.chip.op === 'before' &&
            sameInstant(other.iso, to),
        )
        if (j >= 0) {
          used.add(j)
          chips.push({ field: atom.chip.field, op })
          return
        }
      }
    }
    chips.push(atom.chip)
  })
  return chips
}

/**
 * `where` zo zoznamu → čipy. Rozloží tvar panela Filtre Payloadu (jedno `or` okolo jedného
 * `and`), samotné `and` aj jednoduchý objekt z odkazov; podmienku s viacerými operátormi
 * rozdelí. Čokoľvek iné (OR viacerých vetiev, vnorené or, neznáme pole či operátor) =
 * `custom` — zobrazí sa jeden čip „Vlastný filter“.
 */
export const whereToChips = (
  where: Where | null | undefined,
  fields: FilterFieldDef[],
  ctx: FilterContext,
): { chips: FilterChip[]; custom: boolean } => {
  const custom = { chips: [], custom: true }
  if (!isObject(where) || Object.keys(where).length === 0) return { chips: [], custom: false }
  const defs = new Map(fields.map((f) => [f.name, f]))

  let node: Record<string, unknown> = where
  if (Array.isArray(node.or) && Object.keys(node).length === 1) {
    if (node.or.length !== 1 || !isObject(node.or[0])) return custom
    node = node.or[0]
  }
  const conditions: unknown[] =
    Array.isArray(node.and) && Object.keys(node).length === 1
      ? node.and
      : Object.entries(node).map(([key, value]) => ({ [key]: value }))

  const atoms: Atom[] = []
  for (const condition of conditions) {
    if (!isObject(condition)) return custom
    for (const [field, ops] of Object.entries(condition)) {
      const def = defs.get(field)
      if (!def || !isObject(ops) || Object.keys(ops).length === 0) return custom
      for (const [operator, raw] of Object.entries(ops)) {
        const atom = parseAtom(field, operator, raw, def, ctx)
        if (!atom) return custom
        atoms.push(atom)
      }
    }
  }
  return { chips: mergeRanges(atoms, ctx), custom: false }
}

export type StatusFilter = 'all' | 'published' | 'draft'

/**
 * Ktorý filter stavu platí podľa čipov: žiadny čip stavu = „Všetky“, `_status je X` = X,
 * iný čip stavu (napr. „nie je“) = žiadny z troch.
 */
export const statusOfChips = (chips: FilterChip[]): StatusFilter | null => {
  const status = chips.filter((c) => c.field === '_status')
  if (status.length === 0) return 'all'
  const [only] = status
  return status.length === 1 &&
    only.op === 'is' &&
    (only.value === 'published' || only.value === 'draft')
    ? only.value
    : null
}

/**
 * Filter stavu (čipy galérie) nad ostatnými čipmi: nahradí len podmienku na \`_status\`,
 * ostatné filtre ostanú. Pri „Vlastnom filtri“ (nedá sa rozložiť) začne odznova.
 */
export const withStatusChip = (
  where: Where | null | undefined,
  status: StatusFilter,
  fields: FilterFieldDef[],
  ctx: FilterContext,
): Where => {
  const { chips } = whereToChips(where, fields, ctx)
  const rest = chips.filter((c) => c.field !== '_status')
  return chipsToWhere(
    status === 'all' ? rest : [...rest, { field: '_status', op: 'is', value: status }],
    ctx,
  )
}
