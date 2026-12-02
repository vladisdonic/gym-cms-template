/**
 * `.ics` prvého tréningu (plán 7.3, RFC 5545): udalosť s `TZID=Europe/Bratislava` + VTIMEZONE,
 * `DTEND` = začiatok + `durationMinutes`, `DTSTAMP` v UTC, CRLF, zalamovanie riadkov
 * na 75 oktetov a escapovanie textu. Bezstavové, bez osobných údajov.
 */
import { findOption, type FirstTrainingSlot, zonedClock } from './firstTraining'
import { isDay, TIME_ZONE } from './schedule'

export const ICS_FILENAME = 'gym-prvy-trening.ics'
export const ICS_PATH = '/prvy-trening/kalendar.ics'
const UID_DOMAIN = 'example.com'
const CRLF = '\r\n'
const MAX_OCTETS = 75
/** Token v `first-training.ics.summary`. */
const NAME_TOKEN = '{nazov}'
const DEFAULT_DURATION = 60

/** Odkaz na stiahnutie udalosti termínu: `/prvy-trening/kalendar.ics?slot=12&date=2026-11-14`. */
export const icsHref = (slotId: number, day: string): string =>
  `${ICS_PATH}?${new URLSearchParams({ slot: String(slotId), date: day })}`

/** TEXT hodnota (RFC 5545 3.3.11): `\` `;` `,` a nové riadky. */
export const escapeText = (value: string): string =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')

const encoder = new TextEncoder()

/** Zalomí riadok na najviac 75 oktetov (UTF-8, bez rozdelenia znaku); pokračovanie začína medzerou. */
export const foldLine = (line: string): string => {
  const out: string[] = []
  let current = ''
  let size = 0
  for (const ch of line) {
    const bytes = encoder.encode(ch).length
    if (size + bytes > MAX_OCTETS) {
      out.push(current)
      current = ' '
      size = 1
    }
    current += ch
    size += bytes
  }
  out.push(current)
  return out.join(CRLF)
}

const compact = (day: string, time: string) => `${day.replace(/-/g, '')}T${time.replace(/:/g, '')}`

/** Miestny čas v Bratislave pre `DTSTART;TZID=…`: „20261114T170000“. */
export const localStamp = (ms: number): string => {
  const { day, time } = zonedClock(ms)
  return compact(day, time)
}

/** UTC čas pre `DTSTAMP`: „20261113T091500Z“. */
export const utcStamp = (ms: number): string =>
  `${new Date(ms).toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`

/** Pravidlá stredoeurópskeho času (EU od 1996): posledná nedeľa marca a októbra. */
const VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  `TZID:${TIME_ZONE}`,
  `X-LIC-LOCATION:${TIME_ZONE}`,
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
]

export type IcsEvent = {
  uid: string
  /** Začiatok a koniec (ms od epochy). */
  start: number
  end: number
  /** Čas vytvorenia (ms) pre DTSTAMP. */
  stamp: number
  summary: string
  location?: string | null
  description?: string | null
}

/** Celý VCALENDAR s jednou udalosťou; riadky CRLF, zalomené, posledný tiež ukončený CRLF. */
export const buildIcs = (event: IcsEvent): string => {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gym Starter//Prvy trening//SK',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...VTIMEZONE,
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${utcStamp(event.stamp)}`,
    `DTSTART;TZID=${TIME_ZONE}:${localStamp(event.start)}`,
    `DTEND;TZID=${TIME_ZONE}:${localStamp(event.end)}`,
    `SUMMARY:${escapeText(event.summary)}`,
    ...(event.location?.trim() ? [`LOCATION:${escapeText(event.location.trim())}`] : []),
    ...(event.description?.trim() ? [`DESCRIPTION:${escapeText(event.description.trim())}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(foldLine).join(CRLF) + CRLF
}

/** Texty udalosti z CMS (`first-training.ics`). */
export type IcsTexts = {
  /** „Prvý tréning – {nazov} (Gym Starter)“ */
  summary: string
  location?: string | null
  description?: string | null
}

export type IcsResult = { status: 200; body: string } | { status: 400 | 404; body: string }

const SLOT_RE = /^[1-9]\d{0,9}$/

/**
 * Odpoveď route handlera `/prvy-trening/kalendar.ics?slot=&date=` (čistá funkcia kvôli testom):
 * chýbajúce alebo zle zapísané parametre → 400, termín, ktorý rozvrh neponúka → 404.
 */
export const firstTrainingIcs = ({
  slot,
  date,
  slots,
  closures,
  texts,
  now = Date.now(),
}: {
  slot: string | null
  date: string | null
  slots: readonly FirstTrainingSlot[]
  closures: Iterable<string>
  texts: IcsTexts
  now?: number
}): IcsResult => {
  if (!slot || !date || !SLOT_RE.test(slot) || !isDay(date)) {
    return { status: 400, body: 'Bad Request' }
  }
  const opt = findOption(slots, Number(slot), date, closures, now)
  if (!opt) return { status: 404, body: 'Not Found' }
  return {
    status: 200,
    body: buildIcs({
      uid: `prvy-trening-${compact(opt.day, opt.time.padStart(5, '0'))}-${opt.slotId}@${UID_DOMAIN}`,
      start: opt.start,
      end: opt.start + (opt.durationMinutes > 0 ? opt.durationMinutes : DEFAULT_DURATION) * 60_000,
      stamp: now,
      summary: texts.summary.replaceAll(NAME_TOKEN, opt.name),
      location: texts.location,
      description: texts.description,
    }),
  }
}
