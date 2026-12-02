import type { PayloadRequest } from 'payload'

import type { Doc, Loaded } from './target'

/** Stav uloženia podľa pravidla konceptov (spec 4.2). */
export type SaveMode = { draft: boolean; status?: 'draft' | 'published' }

/**
 * Koncepty: bez `draft` sa zachová stav dokumentu. Posledná verzia je koncept (nepublikovaný
 * dokument alebo publikovaný s čakajúcim konceptom) → zápis ide do konceptu. `draft: false`
 * publikuje vždy s `_status: 'published'` — bez neho by Payload publikovaný dokument
 * s konceptom odpublikoval (overené v M4a, kap. 2 specu).
 */
export const saveMode = ({
  drafts,
  status,
  draft,
}: {
  drafts: boolean
  /** `_status` poslednej verzie (dokument načítaný s `draft: true`). */
  status: unknown
  draft?: boolean
}): SaveMode => {
  if (!drafts) return { draft: false }
  if (draft === false || (draft === undefined && status === 'published')) {
    return { draft: false, status: 'published' }
  }
  return { draft: true, status: 'draft' }
}

/**
 * Publikovanie dokumentu, ktorého posledná verzia je nepublikovaný koncept: Payload pri update
 * zlúči dáta s konceptom, na web by išli aj cudzie rozpracované zmeny (PR #31). Len s výslovným
 * `publishDraft: true` (so súhlasom používateľa). Inak text chyby pre AI.
 */
export const publishBlocked = (
  loaded: Loaded,
  mode: SaveMode,
  publishDraft: boolean | undefined,
): string | undefined =>
  loaded.drafts && !mode.draft && loaded.doc._status !== 'published' && !publishDraft
    ? 'dokument má nepublikovaný koncept. Bez `draft` sa zmena uloží do konceptu; publikovať ho (aj so všetkými jeho rozpracovanými zmenami) smieš len so súhlasom používateľa a `publishDraft: true`.'
    : undefined

/** Jedna veta pre AI: kde zmena je. */
export const whereText = (mode: SaveMode): string =>
  !mode.draft
    ? 'Zmena je na webe.'
    : 'Zmena je v koncepte, na web ide až po publikovaní (`draft: false` a pri nepublikovanom koncepte aj `publishDraft: true`, len so súhlasom používateľa).'

/**
 * Uloží polia dokumentu s právami používateľa kľúča. Pri konceptoch vždy s `_status`
 * zodpovedajúcim `mode` — nikdy `draft: false` bez `_status: 'published'`.
 */
export const saveDoc = async (
  req: PayloadRequest,
  loaded: Loaded,
  id: string | undefined,
  data: Doc,
  mode: SaveMode,
): Promise<Doc> => {
  const payloadData = mode.status ? { ...data, _status: mode.status } : data
  if (loaded.kind === 'collection') {
    return (await req.payload.update({
      collection: loaded.slug as never,
      id: id as string,
      data: payloadData as never,
      draft: mode.draft,
      depth: 0,
      overrideAccess: false,
      req,
    })) as unknown as Doc
  }
  return (await req.payload.updateGlobal({
    slug: loaded.slug as never,
    data: payloadData as never,
    draft: mode.draft,
    depth: 0,
    overrideAccess: false,
    req,
  })) as unknown as Doc
}

/**
 * Uloží polia najvyššej úrovne `touched` z upraveného dokumentu podľa pravidla konceptov.
 * Spoločné pre patch_fields a write_rich_text. Zablokované publikovanie konceptu = text chyby.
 */
export const saveTouched = async (
  req: PayloadRequest,
  loaded: Loaded,
  id: string | undefined,
  touched: { doc: Doc; keys: string[] },
  { draft, publishDraft }: { draft?: boolean; publishDraft?: boolean },
): Promise<{ mode: SaveMode; saved: Doc } | string> => {
  const mode = saveMode({ drafts: loaded.drafts, status: loaded.doc._status, draft })
  const blocked = publishBlocked(loaded, mode, publishDraft)
  if (blocked) return blocked
  const data = Object.fromEntries(touched.keys.map((key) => [key, touched.doc[key]]))
  return { mode, saved: await saveDoc(req, loaded, id, data, mode) }
}
