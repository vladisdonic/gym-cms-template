import { headers } from 'next/headers'
import type { CollectionSlug, FlattenedField, Payload, SanitizedCollectionConfig } from 'payload'
import { cache } from 'react'

import { requestUser } from '../shared/requestUser'
import type { KitI18n } from '../shared/text'
import { fieldAt, relationId, valueAt } from './values'

/** Jazyk adminu pre bunky (rovnaký tvar ako v Nav a na prehľade). */
export type CellI18n = KitI18n

type Doc = Record<string, unknown>
type Id = number | string

export { fieldAt, imageSrc, optionLabel, relationId, valueAt } from './values'

/**
 * Prihlásený používateľ requestu. Bunky nedostávajú `req`: použije sa používateľ, ktorého
 * uložil Nav (`requestUser`, bez dotazu do DB), inak sa zistí z hlavičiek; `React.cache` =
 * najviac raz na request. Mimo requestu (testy) `null` = verejný prístup.
 */
const currentUser = cache(async (payload: Payload) => {
  const known = requestUser()
  if (known !== undefined) return known
  try {
    const { user } = await payload.auth({ headers: await headers() })
    return user ?? null
  } catch {
    return null
  }
})

type Loader = (id: Id) => Promise<Doc | null>

/**
 * Zlúči požiadavky na dokumenty z jedného kola vykreslenia (všetky bunky tabuľky) do jedného
 * dotazu `fetchMany`. Rovnaké ID sa načíta raz; chyba dotazu = bunky bez dát (`null`).
 */
export const createBatchLoader = (fetchMany: (ids: Id[]) => Promise<Doc[]>): Loader => {
  const results = new Map<string, Promise<Doc | null>>()
  let queue: Array<{ key: string; id: Id; resolve: (doc: Doc | null) => void }> = []

  const flush = async () => {
    const batch = queue
    queue = []
    let byId = new Map<string, Doc>()
    try {
      const docs = await fetchMany(batch.map((item) => item.id))
      byId = new Map(docs.map((doc) => [String(doc.id), doc]))
    } catch {
      // Bunka bez dát je lepšia ako spadnutý zoznam (predtým `disableErrors` pri findByID).
    }
    for (const item of batch) item.resolve(byId.get(item.key) ?? null)
  }

  return (id) => {
    const key = String(id)
    const known = results.get(key)
    if (known) return known
    const promise = new Promise<Doc | null>((resolve) => {
      if (queue.length === 0) setTimeout(flush, 0)
      queue.push({ key, id, resolve })
    })
    results.set(key, promise)
    return promise
  }
}

/** Loadery na request podľa kolekcie, vybraných polí a hĺbky. */
const requestLoaders = cache(() => new Map<string, Loader>())

/**
 * Načíta dokument pre bunku s oprávneniami prihláseného používateľa. Bunky celej tabuľky
 * idú jedným dotazom (`id in […]`): 50 riadkov = 1 dotaz, nie 50. Číta len vybrané polia.
 */
export const loadDoc = (
  payload: Payload,
  collection: string,
  id: Id,
  fields: string[],
  depth = 0,
): Promise<Doc | null> => {
  const select = Object.fromEntries(fields.map((f) => [f.split('.')[0], true]))
  const key = `${collection}|${Object.keys(select).sort().join(',')}|${depth}`
  const loaders = requestLoaders()
  let load = loaders.get(key)
  if (!load) {
    load = createBatchLoader(async (ids) => {
      const user = await currentUser(payload)
      const { docs } = await payload.find({
        collection: collection as CollectionSlug,
        where: { id: { in: ids } },
        select,
        depth,
        pagination: false,
        overrideAccess: false,
        user,
      })
      return docs as unknown as Doc[]
    })
    loaders.set(key, load)
  }
  return load(id)
}

export type LookupContext = {
  collectionConfig: Pick<SanitizedCollectionConfig, 'slug' | 'flattenedFields'>
  payload: Payload
  rowData: Doc
}

/**
 * Hodnota z prepojeného dokumentu podľa cesty `relationship.pole`, napr. `training.category`.
 * Vráti aj definíciu poľa (kvôli popiskom options). Keď zoznam relationship stĺpec nenačítal
 * (nie je medzi stĺpcami), dočíta ho z riadku.
 */
export const lookup = async (
  { collectionConfig, payload, rowData }: LookupContext,
  path: string,
): Promise<{ value: unknown; field?: FlattenedField } | null> => {
  const [relName, ...restParts] = path.split('.')
  const rest = restParts.join('.')
  const relField = collectionConfig.flattenedFields.find((f) => f.name === relName)
  if (
    !rest ||
    !relField ||
    (relField.type !== 'relationship' && relField.type !== 'upload') ||
    typeof relField.relationTo !== 'string'
  ) {
    return null
  }

  let relValue = rowData[relName]
  const rowId = relationId(rowData.id)
  if (relValue === undefined && rowId !== undefined) {
    const row = await loadDoc(payload, collectionConfig.slug, rowId, [relName])
    relValue = row?.[relName]
  }
  const id = relationId(Array.isArray(relValue) ? relValue[0] : relValue)
  if (id === undefined) return null

  const related = payload.collections[relField.relationTo]?.config
  const doc = await loadDoc(payload, relField.relationTo, id, [rest])
  return {
    value: valueAt(doc, rest),
    field: related ? fieldAt(related.flattenedFields, rest) : undefined,
  }
}
