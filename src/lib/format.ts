/**
 * Formáty dátumov webu. Dátumy z Payloadu sú timestamptz → vždy deň
 * v Europe/Bratislava cez `zonedDay`, nie lokálny čas servera.
 */
import { DAYS } from './copy'
import { isoWeekday, zonedDay } from './schedule'

const parts = (value: Date | string) => {
  const day = zonedDay(value) // „YYYY-MM-DD“
  const [y, m, d] = day.split('-')
  return { day, y, m, d }
}

/** „03. 10. 2026“ (karta blogu, hlavný článok). */
export const formatDate = (value: Date | string): string => {
  const { y, m, d } = parts(value)
  return `${d}. ${m}. ${y}`
}

/** „Sobota 03. 10. 2026“ (hlavička článku). */
export const formatDateLong = (value: Date | string): string =>
  `${DAYS.full[isoWeekday(parts(value).day)]} ${formatDate(value)}`

/** „09/2015“ (mesiac a rok). */
export const formatMonthYear = (value: Date | string): string => {
  const { y, m } = parts(value)
  return `${m}/${y}`
}

/** Dátum na karte článku: `dateLabel` z CMS („Každý mesiac“) má prednosť pred dátumom. */
export const postDateLabel = (post: { publishedAt: string; dateLabel?: string | null }): string =>
  post.dateLabel?.trim() || formatDate(post.publishedAt)
