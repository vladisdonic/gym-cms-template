/**
 * „Použité na webe“: kde sa záznam (fotka, tréner, tréning) používa. Jeden
 * prechod dátami dokumentu podľa jeho schémy — polia upload/relationship aj v skupinách,
 * poliach, blokoch (`blocks`, `blockReferences`) a v blokoch Lexicalu. Bez Payloadu → unit testy.
 * Schéma DB sa nemení: spätné vzťahy sa počítajú dotazom pri otvorení záznamu.
 */
import type { Block, Field } from 'payload'

export type UsageContext = {
  /** Kolekcia a id hľadaného záznamu (id ako reťazec — DB vracia čísla, route reťazce). */
  target: string
  id: string
  /** Blok podľa slugu (`blockReferences` → `config.blocks`). */
  lookup: (slug: string) => Block | undefined
  /** Bloky v richTexte (Lexical `BlocksFeature`) — projekt ich odovzdá v options. */
  richTextBlocks: Block[]
}

/** Nájdené miesto: cesta v dátach a popis miesta pre editora. */
export type UsageMatch = { path: string; where: string }

type Container = Record<string, unknown>

const isObject = (value: unknown): value is Container =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Text labelu (reťazec alebo `{ sk, en }`); funkciu alebo prázdny label nahradí `fallback`. */
export const labelText = (label: unknown, fallback: string): string => {
  if (typeof label === 'string' && label.trim()) return label
  if (isObject(label)) {
    const value = (label.sk ?? Object.values(label)[0]) as unknown
    if (typeof value === 'string' && value.trim()) return value
  }
  return fallback
}

const fieldLabel = (field: Field): string =>
  labelText((field as { label?: unknown }).label, 'name' in field ? String(field.name) : '')

export const blockLabel = (block: Block): string =>
  labelText(block.labels?.singular, labelText(block.labels?.plural, block.slug))

/** Bloky poľa `blocks`: vložené aj odkazy na `config.blocks`. */
const blocksOf = (field: Extract<Field, { type: 'blocks' }>, ctx: UsageContext): Block[] => [
  ...(field.blocks ?? []),
  ...(field.blockReferences ?? []).flatMap((ref) => {
    const block = typeof ref === 'string' ? ctx.lookup(ref) : ref
    return block ? [block] : []
  }),
]

const relationTargets = (field: Field): string[] => {
  if (field.type !== 'upload' && field.type !== 'relationship') return []
  return Array.isArray(field.relationTo) ? field.relationTo : [field.relationTo]
}

/** Schéma môže odkazovať na `target` (výber kolekcií a globalov, ktoré treba prejsť). */
export const refersTo = (fields: Field[], ctx: UsageContext, seen = new Set<Block>()): boolean =>
  fields.some((field) => {
    if (relationTargets(field).includes(ctx.target)) return true
    if (field.type === 'tabs') return field.tabs.some((tab) => refersTo(tab.fields, ctx, seen))
    // Blok s vlastným richTextom/blokmi môže odkazovať sám na seba → každý blok raz.
    const visit = (block: Block) => {
      if (seen.has(block)) return false
      seen.add(block)
      return refersTo(block.fields, ctx, seen)
    }
    if (field.type === 'blocks') return blocksOf(field, ctx).some(visit)
    if (field.type === 'richText') return ctx.richTextBlocks.some(visit)
    return 'fields' in field ? refersTo(field.fields, ctx, seen) : false
  })

/** Hodnota vzťahu ukazuje na hľadaný záznam (id, dokument, polymorfný `{ relationTo, value }`). */
const pointsTo = (value: unknown, field: Field, ctx: UsageContext): boolean => {
  const targets = relationTargets(field)
  const idOf = (v: unknown) => (isObject(v) ? String(v.id) : String(v))
  const one = (v: unknown): boolean => {
    if (v === null || v === undefined) return false
    if (isObject(v) && 'relationTo' in v) {
      return v.relationTo === ctx.target && v.value != null && idOf(v.value) === ctx.id
    }
    return targets.length === 1 && targets[0] === ctx.target && idOf(v) === ctx.id
  }
  return Array.isArray(value) ? value.some(one) : one(value)
}

type Walk = { path: string[]; where: string | null }

const join = (path: string[]) => path.join('.')

/** Uzly Lexicalu: bloky (`block`, `inlineBlock`) a uzly upload/relationship. */
const walkLexical = (
  node: unknown,
  field: Field,
  ctx: UsageContext,
  at: Walk,
  out: UsageMatch[],
) => {
  if (!isObject(node)) return
  if (isObject(node.root)) return walkLexical(node.root, field, ctx, at, out)
  if ((node.type === 'block' || node.type === 'inlineBlock') && isObject(node.fields)) {
    const block = ctx.richTextBlocks.find((b) => b.slug === (node.fields as Container).blockType)
    if (block) {
      walkFields(
        node.fields as Container,
        block.fields,
        ctx,
        { ...at, where: blockLabel(block) },
        out,
      )
    }
  }
  if (
    (node.type === 'upload' || node.type === 'relationship') &&
    node.relationTo === ctx.target &&
    (isObject(node.value) ? String(node.value.id) : String(node.value)) === ctx.id
  ) {
    out.push({ path: join(at.path), where: at.where ?? fieldLabel(field) })
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) walkLexical(child, field, ctx, at, out)
  }
}

/**
 * Prejde dáta (hĺbka 0) podľa polí a vráti miesta s odkazom na hľadaný záznam. Popis miesta:
 * najbližší blok, inak pole na najvyššej úrovni dokumentu („Úvodná fotka“, „Tréner“).
 */
export const walkFields = (
  data: Container,
  fields: Field[],
  ctx: UsageContext,
  at: Walk = { path: [], where: null },
  out: UsageMatch[] = [],
): UsageMatch[] => {
  for (const field of fields) {
    const name = 'name' in field && field.name ? field.name : null
    if (field.type === 'tabs') {
      for (const tab of field.tabs) {
        if ('name' in tab && tab.name) {
          const value = data[tab.name]
          if (isObject(value)) {
            walkFields(
              value,
              tab.fields,
              ctx,
              step(at, tab.name, labelText(tab.label, tab.name)),
              out,
            )
          }
        } else walkFields(data, tab.fields, ctx, at, out)
      }
      continue
    }
    if (!name) {
      if ('fields' in field) walkFields(data, field.fields, ctx, at, out)
      continue
    }
    const value = data[name]
    const here = step(at, name, fieldLabel(field))
    if (field.type === 'upload' || field.type === 'relationship') {
      if (pointsTo(value, field, ctx)) out.push({ path: join(here.path), where: here.where ?? '' })
    } else if (field.type === 'group' && isObject(value)) {
      walkFields(value, field.fields, ctx, here, out)
    } else if (field.type === 'array' && Array.isArray(value)) {
      value.forEach((item, i) => {
        if (isObject(item)) walkFields(item, field.fields, ctx, step(here, String(i)), out)
      })
    } else if (field.type === 'blocks' && Array.isArray(value)) {
      const blocks = blocksOf(field, ctx)
      value.forEach((item, i) => {
        if (!isObject(item)) return
        const block = blocks.find((b) => b.slug === item.blockType)
        if (block) {
          walkFields(
            item,
            block.fields,
            ctx,
            { path: [...here.path, String(i)], where: blockLabel(block) },
            out,
          )
        }
      })
    } else if (field.type === 'richText') {
      walkLexical(value, field, ctx, here, out)
    }
  }
  return out
}

/** Krok do poľa: popis miesta určí prvé pole na najvyššej úrovni (ak ešte nie je). */
const step = (at: Walk, key: string, label?: string): Walk => ({
  path: [...at.path, key],
  where: at.where ?? label ?? null,
})

/**
 * Cesta na filter zoznamu (`?where[trainer][equals]=id`), ak všetky nálezy kolekcie ležia na
 * jednej ceste bez polí a blokov (bez číselných segmentov); inak `null`.
 */
export const plainPath = (paths: string[]): string | null => {
  const unique = [...new Set(paths)]
  if (unique.length !== 1) return null
  const [only] = unique as [string]
  return only.split('.').some((part) => /^\d+$/.test(part)) ? null : only
}
