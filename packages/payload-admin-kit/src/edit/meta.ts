/** Stav a dátumy dokumentu v bočnom paneli (čisté funkcie → unit testy). */

export type DocStatus = 'draft' | 'published' | 'changed'

/** Rovnaké pravidlo ako `Status` Payloadu; bez draftov `null`. */
export const docStatus = ({
  drafts,
  hasPublishedDoc,
  unpublishedVersionCount,
}: {
  drafts: boolean
  hasPublishedDoc: boolean
  unpublishedVersionCount: number
}): DocStatus | null => {
  if (!drafts) return null
  if (!hasPublishedDoc) return 'draft'
  return unpublishedVersionCount > 0 ? 'changed' : 'published'
}

/** ISO dátum → „3. 9. 2025“ (s časom „12. 11. 2026 18:04“); neplatný → `null`. */
export const formatDocDate = (
  value: unknown,
  { locale = 'sk', time = false }: { locale?: string; time?: boolean } = {},
): string | null => {
  if (typeof value !== 'string' && !(value instanceof Date)) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const day = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).format(date)
  if (!time) return day
  const clock = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date)
  return `${day} ${clock}`
}
