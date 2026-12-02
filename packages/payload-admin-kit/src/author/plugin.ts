import type { CollectionSlug, Config, Endpoint, PayloadRequest } from 'payload'

import { type AuthorId, displayName, hasAuthor, parseIds, validIds } from './model'

const json = (body: unknown, status = 200) => Response.json(body, { status })

/** Kolekcia používateľov adminu (`admin.user`, predvolene `users`). */
export const authorCollection = (config: { admin?: { user?: string } }): string =>
  config.admin?.user ?? 'users'

/**
 * Id → meno autora. Používatelia majú čítanie „admin všetkých, editor seba“, preto sa číta
 * bez kontroly prístupu, ale vráti sa len meno na zobrazenie (`name`, inak e-mail pred „@“).
 */
export const authorNames = async (
  req: PayloadRequest,
  raw: AuthorId[],
): Promise<Record<string, string>> => {
  const slug = authorCollection(req.payload.config)
  const idType =
    req.payload.collections[slug as CollectionSlug]?.customIDType ?? req.payload.db.defaultIDType
  const ids = validIds(raw, idType)
  if (!ids.length) return {}
  const result = await req.payload.find({
    collection: slug as CollectionSlug,
    where: { id: { in: ids } },
    limit: ids.length,
    depth: 0,
    pagination: false,
    overrideAccess: true,
    select: { name: true, email: true },
    req,
  })
  const names: Record<string, string> = {}
  for (const doc of result.docs as { id: AuthorId; name?: unknown; email?: unknown }[]) {
    const name = displayName(doc)
    if (name) names[String(doc.id)] = name
  }
  return names
}

/** `GET /api/kit-authors?ids=1,2` → `{ names: { "1": "Ján" } }`; len pre používateľov adminu. */
export const authorsEndpoint = (config: Config): Endpoint => {
  const users = authorCollection(config)
  return {
    path: '/kit-authors',
    method: 'get',
    handler: async (req) => {
      if (!req.user || req.user.collection !== users) return json({ error: 'Unauthorized' }, 401)
      const ids = parseIds(req.searchParams.get('ids'))
      return json({ names: await authorNames(req, ids) })
    },
  }
}

/** „Kto upravil“: endpoint mien, ak má niektorá kolekcia pole `kitEdit.updatedByField`. */
export const withAuthors = (config: Config): Config =>
  (config.collections ?? []).some((collection) => hasAuthor(collection.fields))
    ? { ...config, endpoints: [...(config.endpoints ?? []), authorsEndpoint(config)] }
    : config
