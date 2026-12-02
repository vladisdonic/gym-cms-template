import type { ArrayField, Block, BlocksField, Field } from 'payload'

/** Nájde definíciu bloku podľa `blockType` (inline `blocks` aj `blockReferences`). */
export type BlockLookup = (slug: string) => Block | undefined

export type Container = Record<string, unknown>

/** Pole s vlastným kľúčom v dátach (po rozbalení `row`, `collapsible`, taby). */
export type DataField = Extract<Field, { name: string }>

/** Cieľ cesty: pole v objekte dát, pri položke poľa/bloku aj zoznam a index. */
type PathTarget = {
  field: DataField
  /** Objekt v dokumente, ktorý pole drží (dokument, skupina, položka poľa, blok). */
  container: Container
  key: string
  /** Len pri ceste na položku (`tickets.<id>`, `layout.2`). */
  item?: {
    items: Container[]
    index: number
    /** Definícia bloku pri `blocks`. */
    block?: Block
  }
}

export const isObject = (value: unknown): value is Container =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Polia na jednej úrovni dát: `row`, `collapsible`, nepomenované taby a skupiny nemajú vlastný
 * kľúč, ich polia patria rodičovi. Pomenovaný tab sa správa ako skupina. `ui` polia vypadnú.
 */
export const levelFields = (fields: Field[]): DataField[] =>
  fields.flatMap((field): DataField[] => {
    if (field.type === 'row' || field.type === 'collapsible') return levelFields(field.fields)
    if (field.type === 'group' && !('name' in field && field.name)) return levelFields(field.fields)
    if (field.type === 'tabs') {
      return field.tabs.flatMap((tab): DataField[] =>
        'name' in tab && tab.name
          ? [{ ...tab, type: 'group', name: tab.name } as DataField]
          : levelFields(tab.fields),
      )
    }
    if (field.type === 'ui' || !('name' in field) || !field.name) return []
    return [field as DataField]
  })

/** Všetky bloky, ktoré pole `blocks` povoľuje. */
export const blocksOf = (field: BlocksField, lookup: BlockLookup): Block[] => [
  ...field.blocks,
  ...(field.blockReferences ?? []).flatMap((ref) => {
    const block = typeof ref === 'string' ? lookup(ref) : ref
    return block ? [block] : []
  }),
]

export const blockOf = (
  field: Field,
  blockType: unknown,
  lookup: BlockLookup,
): Block | undefined => {
  if (field.type !== 'blocks' || typeof blockType !== 'string') return undefined
  return blocksOf(field, lookup).find((b) => b.slug === blockType)
}

/** Polia položky poľa alebo bloku. */
export const itemFields = (
  field: ArrayField | BlocksField,
  item: Container,
  lookup: BlockLookup,
): Field[] | undefined =>
  field.type === 'array' ? field.fields : blockOf(field, item.blockType, lookup)?.fields

/** Index položky podľa `id` (preferované) alebo čísla. */
export const indexOf = (items: unknown, segment: string): number => {
  if (!Array.isArray(items)) return -1
  const byId = items.findIndex((item) => isObject(item) && item.id === segment)
  if (byId >= 0) return byId
  if (/^\d+$/.test(segment)) {
    const index = Number(segment)
    return isObject(items[index]) ? index : -1
  }
  return -1
}

/** Kľúč položky v ceste: `id`, inak index. */
export const itemKey = (item: unknown, index: number): string =>
  isObject(item) && typeof item.id === 'string' && item.id ? item.id : String(index)

/**
 * Cesta v bodkovej notácii (`title`, `story.lead`, `tickets.<id>.price`, `layout.2`) → pole
 * a miesto v dátach. Prázdnu skupinu na ceste založí (zápis do nej). Pri nenájdení `undefined`.
 */
export const resolvePath = (
  fields: Field[],
  data: Container,
  path: string,
  lookup: BlockLookup,
): PathTarget | undefined => {
  const segments = path.split('.').filter(Boolean)
  let current = fields
  let container = data

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]
    const field = levelFields(current).find((f) => f.name === segment)
    if (!field) return undefined
    if (i === segments.length - 1) return { field, container, key: segment }

    if (field.type === 'group') {
      if (!isObject(container[segment])) container[segment] = {}
      container = container[segment] as Container
      current = field.fields
      continue
    }

    if (field.type === 'array' || field.type === 'blocks') {
      const items = container[segment]
      const index = indexOf(items, segments[++i])
      if (index < 0) return undefined
      const list = items as Container[]
      const item = list[index]
      const block = field.type === 'blocks' ? blockOf(field, item.blockType, lookup) : undefined
      if (field.type === 'blocks' && !block) return undefined
      if (i === segments.length - 1) {
        return { field, container, key: segment, item: { items: list, index, block } }
      }
      current = block ? block.fields : (field as ArrayField).fields
      container = item
      continue
    }

    return undefined
  }
  return undefined
}

/**
 * Všetky cesty k poliam v konkrétnom dokumente, ktoré spĺňajú `match` (položky a bloky podľa
 * `id`, inak indexu).
 */
export const listPaths = (
  fields: Field[],
  data: Container,
  lookup: BlockLookup,
  match: (field: DataField) => boolean,
  prefix = '',
): string[] =>
  levelFields(fields).flatMap((field): string[] => {
    const path = `${prefix}${field.name}`
    const value = data[field.name]
    const self = match(field) ? [path] : []

    if (field.type === 'group') {
      return [
        ...self,
        ...listPaths(field.fields, isObject(value) ? value : {}, lookup, match, `${path}.`),
      ]
    }
    if ((field.type === 'array' || field.type === 'blocks') && Array.isArray(value)) {
      return [
        ...self,
        ...value.flatMap((item: unknown, index) => {
          if (!isObject(item)) return []
          const inner = itemFields(field, item, lookup)
          return inner
            ? listPaths(inner, item, lookup, match, `${path}.${itemKey(item, index)}.`)
            : []
        }),
      ]
    }
    return self
  })
