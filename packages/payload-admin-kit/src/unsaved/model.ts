/**
 * Stav uloženia v hlavičke dokumentu a lišta neuložených zmien.
 * Čisté funkcie: relatívny čas a rozhodnutie, či dokument potrebuje lištu.
 */
export type RelativeLabels = {
  seconds: string
  minutes: string
  hours: string
}

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * „pred 3 s“ / „pred 2 min“ / „pred 5 h“; od 24 h `undefined` (volajúci ukáže dátum).
 * Čas z budúcnosti (posunuté hodiny) sa berie ako teraz.
 */
export const relativeTime = (
  now: number,
  then: number,
  labels: RelativeLabels,
): string | undefined => {
  const diff = Math.max(0, now - then)
  if (diff >= DAY) return undefined
  if (diff < MINUTE) return labels.seconds.replace('{n}', String(Math.floor(diff / SECOND)))
  if (diff < HOUR) return labels.minutes.replace('{n}', String(Math.floor(diff / MINUTE)))
  return labels.hours.replace('{n}', String(Math.floor(diff / HOUR)))
}

/**
 * Ako často prepočítať text: do minúty každých 10 s, potom raz za minútu; od 24 h nie
 * (`null`) — text je dátum a nemení sa.
 */
export const tickInterval = (now: number, then: number): number | null => {
  const diff = Math.max(0, now - then)
  if (diff >= DAY) return null
  return diff < MINUTE ? 10 * SECOND : MINUTE
}

type VersionsLike = { drafts?: boolean | { autosave?: unknown } } | boolean | undefined

/** Dokument s automatickým ukladaním (koncepty s autosave) lištu neuložených zmien nemá. */
export const hasAutosave = (docConfig: unknown) => {
  const versions =
    docConfig && typeof docConfig === 'object' && 'versions' in docConfig
      ? (docConfig.versions as VersionsLike)
      : undefined
  return (
    typeof versions === 'object' &&
    typeof versions.drafts === 'object' &&
    Boolean(versions.drafts.autosave)
  )
}
