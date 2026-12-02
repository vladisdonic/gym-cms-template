import { revalidateTag, unstable_cache } from 'next/cache'
import type { GlobalAfterChangeHook, Payload } from 'payload'

import { recentSelect } from './resolve'

/** Tag cache „kedy bol global naposledy upravený“ (karta Naposledy upravené). */
const TAG = 'kit-dashboard-globals'

/**
 * Záloha pre zápisy mimo hookov (priamo do DB): najneskôr po hodine sa dátumy načítajú znova.
 * Bežné uloženie globalu cache vymaže hneď (`revalidateRecentGlobals`).
 */
const BACKSTOP_SECONDS = 3600

type GlobalStamp = { updatedAt: string; status: 'draft' | 'published' }

/**
 * Čas úpravy a stav globalov z karty (všetkých z options, nie podľa oprávnení — jedna položka
 * cache pre všetkých). Prehľad ich inak čítal pri každom otvorení (jeden `findGlobal` na
 * global, s joinmi vnorených array). Výsledok je v data cache Next.js spoločnej pre inštancie
 * servera, preto bez oprávnení používateľa (`overrideAccess`) — kto global vidí, filtruje
 * prehľad mimo cache podľa `permissions`.
 *
 * Obmedzenie: v draft mode (cookie `__prerender_bypass` po otvorení živého náhľadu) Next.js
 * `unstable_cache` obchádza — dátumy sa vtedy čítajú zakaždým (čerstvé, len bez úspory).
 */
export const loadGlobalStamps = (
  payload: Payload,
  slugs: readonly string[],
): Promise<Record<string, GlobalStamp | null>> =>
  unstable_cache(
    async () => {
      const entries = await Promise.all(
        slugs.map(async (slug): Promise<[string, GlobalStamp | null]> => {
          const config = payload.globals.config.find((g) => g.slug === slug)
          if (!config) return [slug, null]
          const drafts = Boolean(config.versions?.drafts)
          // Chyba dotazu (napr. DB sa ešte prebúdza) sa nezachytí: výnimka sa do cache
          // neuloží, karta je bez globalov len v tomto requeste (`Promise.allSettled`).
          const doc = (await payload.findGlobal({
            slug: slug as Parameters<typeof payload.findGlobal>[0]['slug'],
            depth: 0,
            draft: drafts,
            select: recentSelect('id', { drafts }),
            overrideAccess: true,
          })) as unknown as Record<string, unknown>
          if (!doc.updatedAt) return [slug, null]
          return [
            slug,
            {
              updatedAt: String(doc.updatedAt),
              status: doc._status === 'draft' ? 'draft' : 'published',
            },
          ]
        }),
      )
      return Object.fromEntries(entries)
    },
    [TAG, ...slugs],
    { tags: [TAG], revalidate: BACKSTOP_SECONDS },
  )()

/** afterChange globalov z prehľadu: ďalšie otvorenie prehľadu načíta čerstvé dátumy. */
export const revalidateRecentGlobals: GlobalAfterChangeHook = ({ doc, req }) => {
  try {
    // `expire: 0`: prehľad hneď po uložení neukáže staré poradie (bez stale-while-revalidate).
    revalidateTag(TAG, { expire: 0 })
  } catch (err) {
    // Mimo Next servera (payload run, seed) revalidateTag nie je k dispozícii.
    req.payload.logger.debug({ err }, 'admin kit: revalidateTag prehľadu zlyhal')
  }
  return doc
}
