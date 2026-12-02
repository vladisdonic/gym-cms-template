/** Dátumy na prehľade (čisté funkcie, Intl). */

type FormatOptions = { locale: string; timeZone?: string }

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** Kalendárny deň („YYYY-MM-DD“) v danej časovej zóne. */
export const calendarDay = (date: Date, timeZone?: string): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)

const dayDiff = (a: string, b: string) =>
  Math.round((Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / (24 * HOUR))

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1)

/** „Sobota 14. novembra“ */
export const formatToday = (now: Date, { locale, timeZone }: FormatOptions): string =>
  capitalize(
    new Intl.DateTimeFormat(locale, {
      timeZone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(now),
  )

/**
 * Kedy bol záznam upravený: „práve teraz“, „pred 5 min“, „pred 2 h“ (v ten istý deň),
 * „včera“, inak dátum „12. 11.“ (z iného roka „12. 11. 2025“).
 */
export const formatRelative = (
  date: Date,
  now: Date,
  { locale, timeZone, justNow }: FormatOptions & { justNow: string },
): string => {
  const diff = now.getTime() - date.getTime()
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'narrow' })
  const today = calendarDay(now, timeZone)
  const day = calendarDay(date, timeZone)

  if (diff < MINUTE) return justNow
  if (diff < HOUR) return rtf.format(-Math.floor(diff / MINUTE), 'minute')
  if (day === today) return rtf.format(-Math.floor(diff / HOUR), 'hour')
  if (dayDiff(today, day) === 1) return rtf.format(-1, 'day')

  const sameYear = day.slice(0, 4) === today.slice(0, 4)
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: 'numeric',
    month: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date)
}

/** Časť dňa pre pozdrav: ráno 4:00–9:59, deň 10:00–17:59, večer inak. */
export type DayPart = 'morning' | 'day' | 'evening'

export const dayPart = (now: Date, timeZone?: string): DayPart => {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(now),
  )
  if (hour >= 4 && hour < 10) return 'morning'
  if (hour >= 10 && hour < 18) return 'day'
  return 'evening'
}

/** Krstné meno do pozdravu: prvé slovo mena bez titulov s bodkou („Ing.“). */
export const firstName = (name: unknown): string | null => {
  if (typeof name !== 'string') return null
  const word = name
    .trim()
    .split(/\s+/)
    .find((w) => w && !w.endsWith('.'))
  return word ?? null
}
