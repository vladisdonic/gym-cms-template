import type { Block, Field } from 'payload'

import { labelText } from '../entities'
import { type BlockLookup, blocksOf, type DataField, levelFields } from './paths'

/** Strop výstupu `describe_fields` (spec 10, krok 2). Väčší strom sa skráti na prvú úroveň. */
export const DESCRIBE_LIMIT = 8_000

/** Bloky vnorené hlbšie sa nevypíšu (ochrana pred cyklom `blockReferences`). */
const MAX_DEPTH = 6

const DESCRIPTION_MAX = 100

/** `admin` poľa bez rozlíšenia typu (nie každý typ má `description`/`hidden` v typoch). */
const adminOf = (field: DataField) =>
  (field.admin ?? {}) as { description?: unknown; hidden?: unknown; readOnly?: unknown }

type Options = { descriptions: boolean; depth: number }

const short = (text: string) =>
  text.length > DESCRIPTION_MAX ? `${text.slice(0, DESCRIPTION_MAX - 1)}…` : text

const quoted = (label: unknown) => {
  const text = labelText(label)
  return text ? ` „${text}“` : ''
}

/** Typ a obmedzenia poľa v jednom riadku. */
const facts = (field: DataField): string[] => {
  const out: string[] = []
  const f = field as DataField & Record<string, unknown>
  if (f.required) out.push('povinné')
  if (f.hasMany) out.push('viac hodnôt')
  if (field.type === 'select' || field.type === 'radio') {
    const options = field.options.map((o) =>
      typeof o === 'string' ? o : `${o.value}${quoted(o.label)}`,
    )
    out.push(`možnosti: ${options.join(', ')}`)
  }
  if (field.type === 'relationship' || field.type === 'upload') {
    const to = Array.isArray(field.relationTo) ? field.relationTo.join(' | ') : field.relationTo
    out.push(`ID z ${to}`)
  }
  if (field.type === 'array' || field.type === 'blocks') {
    if (typeof f.minRows === 'number' && f.minRows > 0) out.push(`min ${f.minRows}`)
    if (typeof f.maxRows === 'number') out.push(`max ${f.maxRows}`)
  }
  if (field.type === 'number') {
    if (typeof f.min === 'number') out.push(`min ${f.min}`)
    if (typeof f.max === 'number') out.push(`max ${f.max}`)
  }
  if (field.type === 'richText') {
    out.push('Markdown (set_markdown, alebo reťazec v set/insert)')
  }
  if (adminOf(field).readOnly) out.push('len na čítanie')
  return out
}

const line = (path: string, field: DataField, indent: string, options: Options, extra = '') => {
  const facts_ = facts(field)
  const description = options.descriptions ? labelText(adminOf(field).description) : ''
  return [
    `${indent}${path} — ${field.type}${quoted(field.label)}`,
    facts_.length ? `, ${facts_.join(', ')}` : '',
    extra,
    description ? ` · ${short(description)}` : '',
  ].join('')
}

const visible = (field: DataField) =>
  !adminOf(field).hidden && !(field as { virtual?: unknown }).virtual

const describeLevel = (
  fields: Field[],
  lookup: BlockLookup,
  prefix: string,
  indent: string,
  options: Options,
  depth: number,
): string[] =>
  levelFields(fields)
    .filter(visible)
    .flatMap((field): string[] => {
      const path = `${prefix}${field.name}`
      const extra =
        field.type === 'array'
          ? `; riadok: ${path}.<id>`
          : field.type === 'blocks'
            ? `; blok: ${path}.<id>, typy (blockType): ${blocksOf(field, lookup)
                .map((b) => b.slug)
                .join(', ')}`
            : ''
      const head = line(path, field, indent, options, extra)
      if (depth >= options.depth) return [head]
      const inner = `${indent}  `

      if (field.type === 'group') {
        return [head, ...describeLevel(field.fields, lookup, `${path}.`, inner, options, depth + 1)]
      }
      if (field.type === 'array') {
        return [
          head,
          ...describeLevel(field.fields, lookup, `${path}.<id>.`, inner, options, depth + 1),
        ]
      }
      if (field.type === 'blocks') {
        const blocks = blocksOf(field, lookup)
        return [
          head,
          ...blocks.flatMap((block) =>
            describeBlock(block, lookup, `${path}.<id>.`, inner, options, depth + 1),
          ),
        ]
      }
      return [head]
    })

const describeBlock = (
  block: Block,
  lookup: BlockLookup,
  prefix: string,
  indent: string,
  options: Options,
  depth: number,
): string[] => [
  `${indent}[blockType: ${block.slug}]${quoted(block.labels?.singular)}`,
  ...(depth < MAX_DEPTH
    ? describeLevel(block.fields, lookup, prefix, `${indent}  `, options, depth)
    : []),
]

/**
 * Podstrom podľa cesty v schéme: `tickets`, `tickets.<id>.price`, `layout.text` (typ bloku).
 * Segment za poľom/blokmi, ktorý nie je typ bloku, je položka (ID, index) a preskočí sa.
 */
const subtree = (
  fields: Field[],
  path: string,
  lookup: BlockLookup,
): { fields: Field[]; prefix: string } | { block: Block; prefix: string } | undefined => {
  const segments = path.split('.').filter(Boolean)
  let current = fields
  let prefix = ''
  for (let i = 0; i < segments.length; i++) {
    const field = levelFields(current).find((f) => f.name === segments[i])
    if (!field) return undefined
    const last = i === segments.length - 1
    if (last) return { fields: [field], prefix }
    prefix += `${field.name}.`
    if (field.type === 'group') {
      current = field.fields
      continue
    }
    if (field.type === 'array') {
      prefix += '<id>.'
      current = field.fields
      // `tickets.<id>.price` aj `tickets.price`: segment, ktorý nie je pole riadku, je položka.
      if (!levelFields(current).some((f) => f.name === segments[i + 1])) i++
      if (i === segments.length - 1) return { fields: current, prefix }
      continue
    }
    if (field.type === 'blocks') {
      const block = blocksOf(field, lookup).find((b) => b.slug === segments[i + 1])
      if (!block) return undefined
      i++
      prefix += '<id>.'
      if (i === segments.length - 1) return { block, prefix }
      current = block.fields
      continue
    }
    return undefined
  }
  return undefined
}

const render = (
  fields: Field[] | { block: Block },
  lookup: BlockLookup,
  prefix: string,
  options: Options,
) =>
  ('block' in fields
    ? describeBlock(fields.block, lookup, prefix, '', options, 0)
    : describeLevel(fields, lookup, prefix, '', options, 0)
  ).join('\n')

/**
 * Kompaktný strom polí pre AI (spec 4.1): cesta, typ, label, povinné, možnosti, cieľ vzťahu,
 * bloky a ich polia. Nad `DESCRIBE_LIMIT` bez popisov, potom len prvá úroveň s výzvou na `path`.
 */
export const describeFields = (
  fields: Field[],
  lookup: BlockLookup,
  path?: string,
): string | undefined => {
  let root: Field[] | { block: Block } = fields
  let prefix = ''
  if (path) {
    const hit = subtree(fields, path, lookup)
    if (!hit) return undefined
    root = 'block' in hit ? { block: hit.block } : hit.fields
    prefix = hit.prefix
  }

  const full = render(root, lookup, prefix, { descriptions: true, depth: Infinity })
  if (full.length <= DESCRIBE_LIMIT) return full
  const bare = render(root, lookup, prefix, { descriptions: false, depth: Infinity })
  if (bare.length <= DESCRIBE_LIMIT) return bare
  const top = render(root, lookup, prefix, { descriptions: true, depth: 0 })
  return `${top}\n\n(Strom je dlhý, vypísaná je len prvá úroveň. Podrobnosti poľa: describe_fields s \`path\`, napr. \`path: "${levelFields('block' in root ? root.block.fields : root)[0]?.name ?? ''}"\`.)`
}
