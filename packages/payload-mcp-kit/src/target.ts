import type { Block, Field, PayloadRequest } from 'payload'
import { z } from 'zod'

import { keyAllows, notAllowed, type Operation } from './access'
import type { Entities } from './entities'
import type { BlockLookup } from './fields/paths'

export type Doc = Record<string, unknown>

/** Kolekcia s `id`, alebo global. */
export type Target = { collection?: string; global?: string; id?: string }

type EntityInfo = {
  kind: 'collection' | 'global'
  slug: string
  fields: Field[]
  drafts: boolean
}

export type Loaded = EntityInfo & { doc: Doc }

/** Bloky z configu (`blockReferences`) podľa slugu — mapa, ktorú Payload drží pri behu. */
export const blockLookup =
  (req: PayloadRequest): BlockLookup =>
  (slug) =>
    (req.payload.blocks as Record<string, Block | undefined>)[slug]

/**
 * Sanitizovaný config kolekcie/globalu z behu (`req.payload`), len sprístupnené obsahové
 * entity a s oprávnením kľúča na `op`. Pri chybe text pre AI.
 */
export const entityOf = (
  req: PayloadRequest,
  target: Target,
  entities: Entities,
  op: Operation,
): EntityInfo | string => {
  const kind = target.collection ? 'collection' : target.global ? 'global' : undefined
  if (!kind) return 'zadaj `collection` a `id`, alebo `global`.'
  const slug = (target.collection ?? target.global) as string
  const entity =
    kind === 'collection'
      ? entities.collections.find((c) => c.slug === slug && c.kind === 'content')
      : entities.globals.find((g) => g.slug === slug)
  const fields =
    kind === 'collection'
      ? (req.payload.collections as Record<string, { config: { fields: Field[] } } | undefined>)[
          slug
        ]?.config.fields
      : req.payload.config.globals.find((g) => g.slug === slug)?.fields
  if (!entity || !fields)
    return `${kind === 'collection' ? 'kolekcia' : 'global'} „${slug}“ neexistuje.`
  if (!keyAllows(req, slug, op)) return notAllowed(slug, op)
  return { kind, slug, fields, drafts: entity.drafts }
}

/**
 * Jeden dokument s právami používateľa kľúča (`depth: 0`): `draft: true` = posledná verzia
 * vrátane neuverejneného konceptu, `draft: false` = hlavný (publikovaný) záznam.
 */
export const readDoc = async (
  req: PayloadRequest,
  entity: Pick<EntityInfo, 'kind' | 'slug'>,
  id: string | undefined,
  draft: boolean,
): Promise<Doc> =>
  (entity.kind === 'collection'
    ? await req.payload.findByID({
        collection: entity.slug as never,
        id: id as string,
        depth: 0,
        draft,
        overrideAccess: false,
        req,
      })
    : await req.payload.findGlobal({
        slug: entity.slug as never,
        depth: 0,
        draft,
        overrideAccess: false,
        req,
      })) as unknown as Doc

/** Načíta dokument na úpravu: posledná verzia, s ňou sa pracuje aj pri zápise. */
export const load = async (
  req: PayloadRequest,
  target: Target,
  entities: Entities,
  op: Operation,
): Promise<Loaded | string> => {
  const entity = entityOf(req, target, entities, op)
  if (typeof entity === 'string') return entity
  if (entity.kind === 'collection' && !target.id) return 'pri kolekcii chýba `id` dokumentu.'
  return { ...entity, doc: await readDoc(req, entity, target.id, true) }
}

/** Parametre `collection`, `id`, `global` pre zod schému nástroja. */
export const targetShape = (entities: Entities) => {
  const collections = entities.collections.filter((c) => c.kind === 'content').map((c) => c.slug)
  const globals = entities.globals.map((g) => g.slug)
  return {
    collection: (collections.length ? z.enum(collections as [string, ...string[]]) : z.string())
      .optional()
      .describe('Kolekcia dokumentu (spolu s `id`).'),
    id: z.string().optional().describe('ID dokumentu v kolekcii.'),
    global: (globals.length ? z.enum(globals as [string, ...string[]]) : z.string())
      .optional()
      .describe('Global (namiesto kolekcie).'),
  }
}
