/**
 * Čistá logika zoznamu verzií: druh verzie, dvojica „koncept A ×
 * web B“ a skupiny po dňoch. Bez Reactu a Payloadu → unit testy.
 */
import type { AdminKitVersionsLabels } from './types'

/** Minimum z verzie Payloadu (`findVersions`). */
export type VersionRow = {
  id: string | number
  updatedAt: string
  autosave?: boolean
  status?: string
  /** Id autora verzie (`version.updatedBy`); bez poľa chýba. */
  author?: string | number
}

export type VersionKind = 'current' | 'published' | 'autosave' | 'draft' | 'created'

export type VersionItem = VersionRow & {
  kind: VersionKind
  /** Verzia, ktorá je na webe (najnovšia publikovaná). */
  live: boolean
  /** Značka porovnávanej dvojice: A = aktuálny koncept, B = verzia na webe. */
  mark?: 'A' | 'B'
}

/**
 * Verzie zoradené od najnovšej → druh a značky. Najnovší koncept novší ako web je „Aktuálny
 * koncept“ (A), najnovšia publikovaná je na webe (B). Najstaršia verzia celého dokumentu
 * (`complete` = zoznam nie je orezaný) je „Prvá verzia“.
 */
export const classifyVersions = (rows: VersionRow[], complete: boolean): VersionItem[] => {
  const liveIndex = rows.findIndex((row) => row.status === 'published')
  const currentIndex = rows[0] && rows[0].status !== 'published' ? 0 : -1
  return rows.map((row, index) => {
    const live = index === liveIndex
    let kind: VersionKind
    if (index === currentIndex) kind = 'current'
    else if (row.status === 'published') kind = 'published'
    else if (complete && index === rows.length - 1) kind = 'created'
    else kind = row.autosave ? 'autosave' : 'draft'
    const mark =
      index === currentIndex && liveIndex >= 0 ? 'A' : live && currentIndex >= 0 ? 'B' : undefined
    return { ...row, kind, live, ...(mark ? { mark } : {}) }
  })
}

/** Deň v danom časovom pásme ako `YYYY-MM-DD` (na porovnanie dní). */
const dayKey = (date: Date, timeZone?: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)

/** Nadpis skupiny: „Dnes“, „Včera“, „12. novembra“ (iný rok: „12. novembra 2025“). */
export const dayLabel = (
  value: string,
  now: Date,
  labels: Pick<AdminKitVersionsLabels, 'today' | 'yesterday'>,
  timeZone?: string,
  language = 'sk',
): string => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const key = dayKey(date, timeZone)
  if (key === dayKey(now, timeZone)) return labels.today
  if (key === dayKey(new Date(now.getTime() - 86_400_000), timeZone)) return labels.yesterday
  const sameYear = key.slice(0, 4) === dayKey(now, timeZone).slice(0, 4)
  return new Intl.DateTimeFormat(language, {
    timeZone,
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date)
}

/** Čas verzie „14:32“. */
export const timeLabel = (value: string, timeZone?: string, language = 'sk'): string => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(language, { timeZone, hour: 'numeric', minute: '2-digit' }).format(
    date,
  )
}

/** Verzie po dňoch v poradí zoznamu. */
export const groupByDay = <T extends { updatedAt: string }>(
  items: T[],
  label: (item: T) => string,
): { day: string; items: T[] }[] => {
  const groups: { day: string; items: T[] }[] = []
  for (const item of items) {
    const day = label(item)
    const last = groups[groups.length - 1]
    if (last?.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  return groups
}
