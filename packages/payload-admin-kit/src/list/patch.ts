/**
 * Rýchle zápisy zo zoznamu (bunky, peek, hromadné akcie): `POST /api/kit/patch`,
 * telo `{ collection, ids, data }`. Plán 10.13, spec 2026-11-19-admin-zoznamy-pracovna-plocha.
 *
 * Pri kolekciách s draftmi rozhoduje stav na serveri, nie stav riadku v prehliadači: Payload
 * skladá úpravu z najnovšej verzie, takže PATCH bez `draft` na dokumente s rozpísaným
 * konceptom prepíše živý dokument konceptom (a stavom `draft` — zmizne z webu). Najnovšia
 * verzia publikovaná → zapíše sa rovno na web; inak sa uloží do konceptu.
 */
import type { CollectionSlug, Endpoint, PayloadRequest } from 'payload'

import { errorOf, isId, json, readBody, requireUser } from './endpoint'

/** Najviac dokumentov v jednej požiadavke (hromadné akcie zoznamu majú stranu ≤ 100). */
export const PATCH_LIMIT = 100

export type PatchMode = 'published' | 'draft'

export type PatchResult =
  | { id: number | string; mode: PatchMode | 'saved' }
  | { id: number | string; error: string; status: number }

/** Kolekcia → polia, ktoré kit v zozname mení (bunky `editable`, peek, hromadná kategória). */
export type PatchAllowlist = Record<string, string[]>

/**
 * Kolekcia a polia z požiadavky musia byť v allowliste z configu; klient nemôže cez tento
 * endpoint meniť iné kolekcie ani polia. Vráti text chyby a stav, alebo `null`.
 */
export const checkAllowlist = (
  allowlist: PatchAllowlist,
  body: PatchBody,
): { error: string; status: number } | null => {
  const allowed = allowlist[body.collection]
  if (!allowed || allowed.length === 0) {
    return { error: 'Táto kolekcia sa v zozname upravovať nedá.', status: 403 }
  }
  const denied = Object.keys(body.data).filter((key) => !allowed.includes(key))
  return denied.length > 0
    ? { error: `Pole „${denied.join('“, „')}“ sa v zozname upravovať nedá.`, status: 400 }
    : null
}

export type PatchBody = {
  collection: string
  ids: Array<number | string>
  data: Record<string, unknown>
}

/** Ako uložiť podľa stavu najnovšej verzie (`undefined` = kolekcia bez draftov). */
export const patchMode = (latestStatus: unknown): PatchMode =>
  latestStatus === 'published' ? 'published' : 'draft'

/**
 * Overí telo požiadavky. Stav (`_status`) a systémové polia sa z dát vyhodia — o publikovaní
 * rozhoduje endpoint, nie klient.
 */
export const parsePatchBody = (body: unknown): PatchBody | string => {
  if (!body || typeof body !== 'object') return 'Chýbajú dáta.'
  const { collection, ids, data } = body as Record<string, unknown>
  if (typeof collection !== 'string' || collection === '') return 'Chýba kolekcia.'
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every(isId)) return 'Chýbajú záznamy.'
  if (ids.length > PATCH_LIMIT) return `Naraz najviac ${PATCH_LIMIT} záznamov.`
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'Chýbajú dáta.'
  const clean = Object.fromEntries(
    Object.entries(data).filter(
      ([key]) => !['_status', 'id', 'createdAt', 'updatedAt', 'deletedAt'].includes(key),
    ),
  )
  if (Object.keys(clean).length === 0) return 'Chýbajú dáta.'
  return { collection, ids: [...new Set(ids)], data: clean }
}

/**
 * Každý dokument vo vlastnej operácii s `req` požiadavky: Payload pri nej otvorí transakciu
 * a po commite (alebo chybe) ju z `req` odstráni, takže chyba jedného nevráti späť už
 * uložené. Oprávnenia, validácia, hooky aj zámok dokumentu platia ako pri uložení v admine
 * (`overrideAccess: false`, `overrideLock: false`); vlastná validácia tu nie je.
 */
const patchOne = async (
  req: PayloadRequest,
  collection: CollectionSlug,
  drafts: boolean,
  id: number | string,
  data: Record<string, unknown>,
): Promise<PatchResult> => {
  const { payload } = req
  try {
    // Stav najnovšej verzie tesne pred zápisom (nie dávkovo vopred): autosave kolegu medzi
    // čítaním a zápisom by inak zverejnil jeho rozpísaný koncept.
    let mode: PatchMode | 'saved' = 'saved'
    if (drafts) {
      const latest = await payload.findByID({
        collection,
        id,
        draft: true,
        depth: 0,
        select: { _status: true } as never,
        overrideAccess: false,
        req,
      })
      mode = patchMode((latest as { _status?: unknown })._status)
    }
    const draft = mode === 'draft'
    await payload.update({
      collection,
      id,
      data,
      draft,
      depth: 0,
      select: {} as never,
      overrideAccess: false,
      overrideLock: false,
      req,
    })
    return { id, mode }
  } catch (error) {
    return { id, ...errorOf(error) }
  }
}

export const patchEndpoint = (allowlist: PatchAllowlist): Endpoint => ({
  path: '/kit/patch',
  method: 'post',
  handler: async (req) => {
    const unauthorized = requireUser(req)
    if (unauthorized) return unauthorized
    const parsed = parsePatchBody(await readBody(req))
    if (typeof parsed === 'string') return json({ error: parsed }, 400)

    const collection = req.payload.collections[parsed.collection as CollectionSlug]?.config
    if (!collection) return json({ error: 'Neznáma kolekcia.' }, 400)
    const denied = checkAllowlist(allowlist, parsed)
    if (denied) return json({ error: denied.error }, denied.status)
    const slug = collection.slug as CollectionSlug
    // Pri draftoch rozhoduje najnovšia verzia na serveri (nie stav riadku v prehliadači).
    const drafts = Boolean(collection.versions?.drafts)

    const results: PatchResult[] = []
    for (const id of parsed.ids) {
      results.push(await patchOne(req, slug, drafts, id, parsed.data))
    }
    return json({ results })
  },
})
