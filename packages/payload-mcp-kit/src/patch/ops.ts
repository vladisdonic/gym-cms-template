import { randomBytes } from 'node:crypto'

import type { Block, Field, RichTextField } from 'payload'

import {
  type BlockLookup,
  blockOf,
  blocksOf,
  type Container,
  type DataField,
  indexOf,
  isObject,
  itemFields,
  itemKey,
  levelFields,
  resolvePath,
} from '../fields/paths'

export type Op =
  | { op: 'set'; path: string; value: unknown; force?: boolean }
  | { op: 'set_markdown'; path: string; markdown: string; force?: boolean }
  | { op: 'insert'; path: string; value: unknown; index?: number }
  | { op: 'move'; path: string; to: number }
  | { op: 'remove'; path: string }

/** Prevod richText ↔ Markdown editorom konkrétneho poľa (vstrekuje nástroj, testy ho fejkujú). */
export type RichTextConverter = {
  toLexical: (field: RichTextField, markdown: string) => unknown
  toMarkdown: (field: RichTextField, value: unknown) => string
  /** Počet blokov (galéria, citát…) v hodnote; Markdown ich nevyjadrí. */
  countBlocks: (value: unknown) => number
}

export type OpResult = {
  op: Op['op']
  path: string
  before?: unknown
  after?: unknown
  /** `insert`: ID nového riadku/bloku a jeho index. */
  id?: string
  index?: number
}

export type ApplyResult =
  | { ok: true; doc: Container; results: OpResult[]; touched: string[] }
  | { ok: false; index: number; error: string }

/** Čo Markdown nevyjadrí; do chybových hlášok o strate obsahu. */
export const LOSSY = 'bloky (galéria, citát…), fotky, vzťahy alebo interné odkazy na iné stránky'

class OpError extends Error {}

/** ID riadku ako ho tvorí Payload (24 hex znakov, ObjectId). */
const newRowId = (): string => randomBytes(12).toString('hex')

type ItemField = Extract<DataField, { type: 'array' | 'blocks' }>

/** Čo urobiť s hodnotou richText poľa pri prechode. */
type Leaf = (field: RichTextField, value: unknown) => unknown

/** Prejde hodnotu poľa (skupiny, riadky, bloky) a hodnoty richText polí nahradí cez `leaf`. */
const mapRichText = (
  field: DataField,
  value: unknown,
  lookup: BlockLookup,
  leaf: Leaf,
): unknown => {
  if (field.type === 'richText') return leaf(field, value)
  if (field.type === 'group' && isObject(value)) return mapObject(field.fields, value, lookup, leaf)
  if ((field.type === 'array' || field.type === 'blocks') && Array.isArray(value)) {
    return value.map((item: unknown) => mapItem(field, item, lookup, leaf))
  }
  return value
}

const mapObject = (fields: Field[], value: Container, lookup: BlockLookup, leaf: Leaf) => {
  const out: Container = { ...value }
  for (const field of levelFields(fields)) {
    if (field.name in out) out[field.name] = mapRichText(field, out[field.name], lookup, leaf)
  }
  return out
}

const mapItem = (field: ItemField, item: unknown, lookup: BlockLookup, leaf: Leaf): unknown => {
  if (!isObject(item)) return item
  const fields = itemFields(field, item, lookup)
  return fields ? mapObject(fields, item, lookup, leaf) : item
}

/** Na uloženie: reťazec v richText poli = Markdown → Lexical; objekt (Lexical JSON) ostáva. */
const storing =
  (convert: RichTextConverter): Leaf =>
  (field, value) =>
    typeof value === 'string' ? convert.toLexical(field, value) : value

/**
 * Do odpovede: richText ako Markdown, ktorým sa dá hodnota vrátiť. Ak text obsahuje prvky, ktoré
 * Markdown nevyjadrí (bloky, fotky, interné odkazy), ostane Lexical JSON — inak by vrátenie
 * (insert/set s touto hodnotou) o ne prišlo.
 */
const showing =
  (convert: RichTextConverter): Leaf =>
  (field, value) =>
    isObject(value) && convert.countBlocks(value) === 0 ? convert.toMarkdown(field, value) : value

/**
 * Nápoveda pri zlej ceste: miesto, kde sa cesta zlomila, a čo tam existuje (polia úrovne alebo
 * kľúče riadkov/blokov).
 */
const pathHint = (fields: Field[], data: Container, path: string, lookup: BlockLookup): string => {
  const segments = path.split('.').filter(Boolean)
  let current = fields
  let container: Container = data
  let prefix = ''
  for (let i = 0; i < segments.length; i++) {
    const level = levelFields(current)
    const field = level.find((f) => f.name === segments[i])
    if (!field) {
      return `„${prefix}${segments[i]}“ neexistuje. Polia na tejto úrovni: ${level.map((f) => `${prefix}${f.name}`).join(', ')}.`
    }
    prefix += `${field.name}.`
    if (field.type === 'group') {
      current = field.fields
      container = isObject(container[field.name]) ? (container[field.name] as Container) : {}
      continue
    }
    if (field.type === 'array' || field.type === 'blocks') {
      const items = Array.isArray(container[field.name]) ? (container[field.name] as unknown[]) : []
      const segment = segments[i + 1]
      const index = segment === undefined ? -1 : indexOf(items, segment)
      if (index < 0) {
        const keys = items.map((item, n) => {
          const type = isObject(item) && item.blockType ? ` (${String(item.blockType)})` : ''
          return `${prefix}${itemKey(item, n)}${type}`
        })
        return segment === undefined
          ? `„${path}“ je celé pole; riadky: ${keys.join(', ') || 'žiadne'}.`
          : `riadok „${prefix}${segment}“ neexistuje. Riadky: ${keys.join(', ') || 'žiadne'}.`
      }
      const item = items[index] as Container
      i++
      prefix += `${segment}.`
      const inner = itemFields(field, item, lookup)
      if (!inner) return `blok „${String(item.blockType)}“ nie je v poli „${field.name}“ povolený.`
      current = inner
      container = item
      continue
    }
    return `„${prefix.slice(0, -1)}“ je ${field.type} a nemá vnorené polia.`
  }
  return `cesta „${path}“ sa nedá použiť.`
}

/** Prvky, ktoré Markdown nevyjadrí, vo všetkých richText poliach hodnoty (aj vnorených). */
const lossyIn = (walk: (leaf: Leaf) => unknown, convert: RichTextConverter): number => {
  let count = 0
  walk((_field, v) => {
    count += convert.countBlocks(v)
    return v
  })
  return count
}

const checkBlocksKept = (lost: number, force: boolean | undefined) => {
  if (lost > 0 && !force) {
    throw new OpError(
      `zápis by odstránil alebo pokazil ${lost} prvok(y) — ${LOSSY} —, ktoré Markdown nevyjadrí. Pošli \`force: true\`, ak sa majú odstrániť.`,
    )
  }
}

const applyOne = (
  fields: Field[],
  doc: Container,
  op: Op,
  lookup: BlockLookup,
  convert: RichTextConverter,
): OpResult => {
  const hit = resolvePath(fields, doc, op.path, lookup)
  if (!hit) throw new OpError(pathHint(fields, doc, op.path, lookup))
  const store = storing(convert)
  const display = showing(convert)
  const show = (field: DataField, value: unknown) => mapRichText(field, value, lookup, display)

  if (op.op === 'set' || op.op === 'set_markdown') {
    if (hit.item) {
      if (op.op === 'set_markdown') throw new OpError('set_markdown patrí na richText pole.')
      const field = hit.field as ItemField
      const { items, index } = hit.item
      if (!isObject(op.value)) throw new OpError('hodnota riadku/bloku musí byť objekt.')
      const old = items[index]
      // Typ bloku pred prevodom: podľa neho sa nájdu richText polia bloku.
      const value: Container =
        field.type === 'blocks'
          ? { blockType: old.blockType, ...op.value, id: old.id }
          : { ...op.value, id: old.id }
      if (field.type === 'blocks' && !blockOf(field, value.blockType, lookup)) {
        throw new OpError(`blok „${String(value.blockType)}“ v poli „${field.name}“ nie je.`)
      }
      const next = mapItem(field, value, lookup, store) as Container
      checkBlocksKept(
        lossyIn((leaf) => mapItem(field, old, lookup, leaf), convert) -
          lossyIn((leaf) => mapItem(field, next, lookup, leaf), convert),
        op.force,
      )
      items[index] = next
      return {
        op: op.op,
        path: op.path,
        before: mapItem(field, old, lookup, display),
        after: mapItem(field, next, lookup, display),
      }
    }

    const { field, container, key } = hit
    const old = container[key]
    let next: unknown
    if (op.op === 'set_markdown') {
      if (field.type !== 'richText') throw new OpError(`„${op.path}“ nie je richText pole.`)
      next = convert.toLexical(field, op.markdown)
    } else {
      next = mapRichText(field, op.value, lookup, store)
    }
    checkBlocksKept(
      lossyIn((leaf) => mapRichText(field, old, lookup, leaf), convert) -
        lossyIn((leaf) => mapRichText(field, next, lookup, leaf), convert),
      op.force,
    )
    container[key] = next
    return { op: op.op, path: op.path, before: show(field, old), after: show(field, next) }
  }

  if (op.op === 'insert') {
    if (hit.item || (hit.field.type !== 'array' && hit.field.type !== 'blocks')) {
      throw new OpError(
        `insert patrí na pole riadkov alebo blokov (napr. „${op.path.split('.').slice(0, -1).join('.') || op.path}“), nie na „${op.path}“.`,
      )
    }
    const field = hit.field
    if (!isObject(op.value)) throw new OpError('vkladaný riadok/blok musí byť objekt.')
    let block: Block | undefined
    if (field.type === 'blocks') {
      block = blockOf(field, op.value.blockType, lookup)
      if (!block) {
        const types = blocksOf(field, lookup).map((b) => b.slug)
        throw new OpError(
          `blok potrebuje \`blockType\`, jeden z: ${types.join(', ')} (polia ukáže describe_fields s path „${field.name}.<typ>“).`,
        )
      }
    }
    const current = hit.container[hit.key]
    const items: unknown[] = Array.isArray(current) ? current : []
    hit.container[hit.key] = items
    const index = op.index ?? items.length
    if (!Number.isInteger(index) || index < 0 || index > items.length) {
      throw new OpError(`index ${index} je mimo 0–${items.length}.`)
    }
    const id = newRowId()
    const row = mapItem(field, { ...op.value, id }, lookup, store)
    items.splice(index, 0, row)
    return {
      op: op.op,
      path: op.path,
      after: mapItem(field, row, lookup, display),
      id,
      index,
    }
  }

  if (!hit.item) {
    throw new OpError(`${op.op} patrí na riadok alebo blok (napr. „${op.path}.<id>“).`)
  }
  const field = hit.field as ItemField
  const { items, index } = hit.item

  if (op.op === 'move') {
    const to = op.to
    if (!Number.isInteger(to) || to < 0 || to >= items.length) {
      throw new OpError(`cieľový index ${to} je mimo 0–${items.length - 1}.`)
    }
    const [row] = items.splice(index, 1)
    items.splice(to, 0, row)
    return { op: op.op, path: op.path, before: index, after: to }
  }

  const [removed] = items.splice(index, 1)
  return { op: op.op, path: op.path, before: mapItem(field, removed, lookup, display) }
}

/**
 * Aplikuje operácie na kópiu dokumentu, všetky alebo žiadnu (spec 4.2). Vráti nový dokument,
 * hodnoty pred/po a polia najvyššej úrovne, ktoré sa zmenili (tie sa uložia).
 */
export const applyOps = (
  fields: Field[],
  doc: Container,
  ops: Op[],
  lookup: BlockLookup,
  convert: RichTextConverter,
): ApplyResult => {
  const draft = structuredClone(doc)
  const results: OpResult[] = []
  const touched = new Set<string>()
  for (let i = 0; i < ops.length; i++) {
    try {
      results.push(applyOne(fields, draft, ops[i], lookup, convert))
      // Uloží sa len pole najvyššej úrovne (pomenovaný tab/skupina alebo pole), v ktorom zmena je.
      touched.add(ops[i].path.split('.')[0])
    } catch (error) {
      if (error instanceof OpError) return { ok: false, index: i, error: error.message }
      throw error
    }
  }
  return { ok: true, doc: draft, results, touched: [...touched] }
}
