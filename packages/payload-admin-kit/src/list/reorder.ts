/**
 * Ručné poradie ťahaním nad existujúcim číselným poľom (\`order\`), bez zmeny
 * schémy: \`POST /api/kit/reorder\` s telom \`{ collection, ids }\` = celé nové poradie kolekcie.
 * Prečísluje na 10, 20, 30… a zapíše len záznamy, ktorým sa hodnota zmenila. Keď \`ids\`
 * nezahŕňajú všetky záznamy (medzitým niekto pridal či zmazal), odmietne (409). Zápisy idú
 * v jednej transakcii: chyba jedného (zámok, oprávnenie) vráti späť všetky, lebo čiastočné
 * prečíslovanie by poradie na webe rozbilo.
 */
import {
  type CollectionSlug,
  commitTransaction,
  type Endpoint,
  initTransaction,
  killTransaction,
  type PayloadRequest,
} from 'payload'

import { errorOf, isId, json, readBody, requireUser } from './endpoint'
import type { AdminKitReorderOptions } from './types'

export const ORDER_STEP = 10

/** Kolekcia → pole poradia (\`workspace.reorder\`). */
export type ReorderAllowlist = Record<string, string>

type Id = number | string

/** Nové hodnoty poradia: len zmenené (poradie podľa \`ids\`, krok 10). */
export const renumber = (
  ids: Id[],
  current: Map<string, unknown>,
): Array<{ id: Id; value: number }> =>
  ids.flatMap((id, index) => {
    const value = (index + 1) * ORDER_STEP
    return current.get(String(id)) === value ? [] : [{ id, value }]
  })

/** Presun záznamu v poradí (ťahanie z \`from\` na \`to\`, indexy v novom poli). */
export const moveId = <T>(ids: T[], from: number, to: number): T[] => {
  if (from === to || from < 0 || from >= ids.length) return ids
  const next = [...ids]
  const [item] = next.splice(from, 1)
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item)
  return next
}

/**
 * Index vloženia pri ťahaní: prvý riadok, ktorého stred je pod ukazovateľom (polohy riadkov
 * zhora nadol, \`y\` v tom istom súradnicovom systéme).
 */
export const dropIndex = (boxes: Array<{ top: number; height: number }>, y: number): number => {
  const index = boxes.findIndex((box) => y < box.top + box.height / 2)
  return index === -1 ? boxes.length : index
}

export const reorderEndpoint = (
  allowlist: ReorderAllowlist,
  options: AdminKitReorderOptions = {},
): Endpoint => ({
  path: '/kit/reorder',
  method: 'post',
  handler: async (req: PayloadRequest) => {
    const unauthorized = requireUser(req)
    if (unauthorized) return unauthorized
    const { collection, ids } = ((await readBody(req)) ?? {}) as {
      collection?: unknown
      ids?: unknown
    }
    if (typeof collection !== 'string' || !Array.isArray(ids) || !ids.every(isId)) {
      return json({ error: 'Chýba kolekcia alebo poradie.' }, 400)
    }
    const field = allowlist[collection]
    if (!field) return json({ error: 'Táto kolekcia sa ťahaním radiť nedá.' }, 403)
    if (new Set(ids.map(String)).size !== ids.length || ids.length > 500) {
      return json({ error: 'Neplatné poradie.' }, 400)
    }

    const { payload } = req
    const slug = collection as CollectionSlug
    const { docs, totalDocs } = await payload.find({
      collection: slug,
      depth: 0,
      pagination: false,
      select: { [field]: true } as never,
      overrideAccess: false,
      req,
    })
    const current = new Map(
      (docs as unknown as Array<Record<string, unknown>>).map((doc) => [
        String(doc.id),
        doc[field],
      ]),
    )
    if (totalDocs !== ids.length || ids.some((id) => !current.has(String(id)))) {
      return json({ error: 'Zoznam sa medzitým zmenil. Obnovte stránku a skúste znova.' }, 409)
    }

    const updates = renumber(ids, current)
    const shouldCommit = await initTransaction(req)
    try {
      for (const { id, value } of updates) {
        await payload.update({
          collection: slug,
          id,
          data: { [field]: value },
          depth: 0,
          select: {} as never,
          overrideAccess: false,
          overrideLock: false,
          req,
          ...(options.context ? { context: options.context } : {}),
        })
      }
      if (shouldCommit) await commitTransaction(req)
      await options.afterCommit?.(req)
      return json({ updated: updates.length })
    } catch (error) {
      if (shouldCommit) await killTransaction(req)
      const { error: message, status } = errorOf(error, 'Poradie sa nepodarilo uložiť.')
      return json({ error: message }, status)
    }
  },
})
