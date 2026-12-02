/**
 * Rozvrh: typy a čisté funkcie nad slotmi z CMS. Všetky dni sa počítajú
 * v Europe/Bratislava, nie v časovej zóne servera či prehliadača.
 * `firstTraining.ts` doplní .
 */
import type { PillColor } from '@gym-cms/admin-kit'

import type { ScheduleSlot, Trainer, Training } from '@/payload-types'

import { DAYS, TRAINING_FORMS } from './copy'

export const TIME_ZONE = 'Europe/Bratislava'

export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const
export type Weekday = (typeof WEEKDAYS)[number]

export type TrainingCategory = 'mix' | 'zac' | 'deti' | 'zeny' | 'fight'

/**
 * Farby štítkov kategórií v admine (design board → Kategórie tréningov). Jedna mapa pre
 * zoznamy (Tréningy, Rozvrh) aj widget „Dnes v rozvrhu“ na prehľade.
 */
export const TRAINING_CATEGORY_COLORS = {
  mix: 'green',
  zac: 'blue',
  deti: 'amber',
  zeny: 'pink',
  fight: 'purple',
} as const satisfies Record<TrainingCategory, PillColor>
export type Audience = 'adult' | 'zena' | 'kid9' | 'kid12'

export type SlotTraining = {
  id: number
  name: string
  slug: string
  category: TrainingCategory
  durationMinutes: number
  firstTrainingAudience: Audience[]
  order: number
}

export type Slot = {
  id: number
  weekday: Weekday
  /** „HH:MM“, napr. „07:00“; na zobrazenie `formatTime`. */
  time: string
  training: SlotTraining
  trainerName: string | null
  /** Kalendárny deň v Bratislave, „YYYY-MM-DD“. */
  validFrom: string
  validTo: string | null
  excludeFromFirstTraining: boolean
  note: string | null
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** „7:00“ / „07:00“ → „07:00“; neplatný čas → null. */
export const normalizeTime = (value: string): string | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${m[2]}`
}

/** „07:00“ → „7:00“ (zápis z návrhu). */
export const formatTime = (time: string): string => time.replace(/^0(\d)/, '$1')

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/**
 * Kalendárny deň v Bratislave („YYYY-MM-DD“). Reťazec „YYYY-MM-DD“ ostáva bez zmeny,
 * ISO čas z Payloadu (napr. „2026-08-31T22:00:00.000Z“ = polnoc v Bratislave) sa prepočíta.
 */
export const zonedDay = (value: Date | string): string => {
  if (typeof value === 'string' && DAY_RE.test(value)) return value
  return dayFormatter.format(typeof value === 'string' ? new Date(value) : value)
}

/** Skutočný kalendárny deň „YYYY-MM-DD“ (nie „2027-02-30“) — vstup z URL či tela požiadavky. */
export const isDay = (value: unknown): value is string => {
  if (typeof value !== 'string' || !DAY_RE.test(value)) return false
  // Mesiac 13 či deň 32 je neplatný dátum (toISOString by hodil výnimku), 02-30 by sa posunul.
  const date = new Date(`${value}T12:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** Id vzťahu Payloadu: číslo alebo načítaný dokument s `id`. */
export const relId = (value: unknown): number | undefined => {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number') {
    return value.id
  }
  return undefined
}

/** ISO deň v týždni (1 = pondelok … 7 = nedeľa) pre „YYYY-MM-DD“. */
export const isoWeekday = (day: string): Weekday => {
  const sunday0 = new Date(`${day}T12:00:00Z`).getUTCDay()
  return (((sunday0 + 6) % 7) + 1) as Weekday
}

/**
 * Dokument `schedule-slots` z Payloadu (s `training` načítaným cez depth ≥ 1) → `Slot`.
 * Slot bez načítaného tréningu alebo s neplatným časom vráti null.
 */
/**
 * Polia dokumentu `schedule-slots`, ktoré `toSlot` číta. Dotaz so `select`/`populate`
 * (widget adminu) tak typecheck stráži: pole mimo výberu tu chýba a TypeScript ho nepustí.
 */
export type SlotDoc = Pick<
  ScheduleSlot,
  'id' | 'weekday' | 'time' | 'validFrom' | 'validTo' | 'excludeFromFirstTraining' | 'note'
> & {
  training: number | SlotTrainingDoc
  trainer?: number | Pick<Trainer, 'name'> | null
}

type SlotTrainingDoc = Pick<
  Training,
  'id' | 'name' | 'slug' | 'category' | 'durationMinutes' | 'order'
> &
  Partial<Pick<Training, 'firstTrainingAudience'>>

export const toSlot = (doc: SlotDoc): Slot | null => {
  const t = doc.training
  const time = normalizeTime(doc.time)
  if (typeof t !== 'object' || !t || !time) return null
  return {
    id: doc.id,
    weekday: Number(doc.weekday) as Weekday,
    time,
    training: {
      id: t.id,
      name: t.name,
      slug: t.slug,
      category: t.category,
      durationMinutes: t.durationMinutes,
      firstTrainingAudience: t.firstTrainingAudience ?? [],
      order: t.order ?? 0,
    },
    trainerName: typeof doc.trainer === 'object' && doc.trainer ? doc.trainer.name : null,
    validFrom: zonedDay(doc.validFrom),
    validTo: doc.validTo ? zonedDay(doc.validTo) : null,
    excludeFromFirstTraining: Boolean(doc.excludeFromFirstTraining),
    note: doc.note ?? null,
  }
}

export const toSlots = (docs: readonly SlotDoc[]): Slot[] =>
  docs.map(toSlot).filter((s): s is Slot => s !== null)

/** Dni bez tréningu z `trainings-page.closures` ako množina „YYYY-MM-DD“. */
export const closureDays = (closures: ReadonlyArray<{ date: string }> | null | undefined) =>
  new Set((closures ?? []).map((c) => zonedDay(c.date)))

export const isSlotValidOn = (slot: Pick<Slot, 'validFrom' | 'validTo'>, day: string): boolean =>
  slot.validFrom <= day && (!slot.validTo || day <= slot.validTo)

export const compareSlots = (a: Slot, b: Slot): number =>
  a.weekday - b.weekday ||
  a.time.localeCompare(b.time) ||
  a.training.order - b.training.order ||
  a.training.name.localeCompare(b.training.name, 'sk')

/** Sloty rozvrhu platného v daný deň (validFrom ≤ deň ≤ validTo), zoradené po dňoch a časoch. */
export const getActiveSlots = (
  slots: readonly Slot[],
  date: Date | string = new Date(),
): Slot[] => {
  const day = zonedDay(date)
  return slots.filter((slot) => isSlotValidOn(slot, day)).sort(compareSlots)
}

/** Sloty zoskupené podľa dňa v týždni (1–7), každý deň zoradený. */
export const slotsByWeekday = (slots: readonly Slot[]): Record<Weekday, Slot[]> => {
  const out = Object.fromEntries(WEEKDAYS.map((d) => [d, [] as Slot[]])) as Record<Weekday, Slot[]>
  for (const slot of [...slots].sort(compareSlots)) out[slot.weekday].push(slot)
  return out
}

export type WeekTotals = {
  /** Počet tréningov týždenne (28). */
  total: number
  /** Počet rôznych skupín/tréningov (8). */
  groups: number
  /** Najskorší začiatok v týždni na zobrazenie („7:00“), null pri prázdnom rozvrhu. */
  earliest: string | null
}

/** Štatistiky týždňa nad už vyfiltrovanými (aktívnymi) slotmi. */
export const weekTotals = (slots: readonly Slot[]): WeekTotals => {
  const times = slots.map((s) => s.time).sort()
  return {
    total: slots.length,
    groups: new Set(slots.map((s) => s.training.id)).size,
    earliest: times.length ? formatTime(times[0]) : null,
  }
}

/** Slovenské skloňovanie podľa počtu: [1, 2–4, 0 a 5+]. */
export const plural = (n: number, forms: readonly [string, string, string]): string => {
  const abs = Math.abs(n)
  if (abs === 1) return forms[0]
  if (abs >= 2 && abs <= 4) return forms[1]
  return forms[2]
}

/** „tréning“ / „tréningy“ / „tréningov“. */
export const trainingsWord = (n: number): string => plural(n, TRAINING_FORMS)

/** „28 tréningov“, „3 tréningy“, „1 tréning“. */
export const formatTrainingsCount = (n: number): string => `${n} ${trainingsWord(n)}`

/** Titulok slotu v adminovi: „Po 17:00 · Kurz pre začiatočníkov“. */
export const slotLabel = (weekday: Weekday, time: string, trainingName: string): string =>
  `${DAYS.short[weekday]} ${formatTime(time)} · ${trainingName}`.trim()

// ---------------------------------------------------------------------------
// Text „kedy“ pri skupine (`.grp-when`)
// ---------------------------------------------------------------------------

const DAY_SEP = ' · '
const RANGE_SEP = ' – '
/** Od koľkých po sebe idúcich dní sa píše rozsah „Po – Št“. */
const RANGE_MIN = 3

/** Dni v týždni → „Po – Št“ (≥ 3 po sebe), inak „Po · St · Pi“; zmiešané „Po – St · Pi“. */
export const formatDays = (days: readonly Weekday[]): string => {
  const sorted = [...new Set(days)].sort((a, b) => a - b)
  const runs: Weekday[][] = []
  for (const d of sorted) {
    const run = runs.at(-1)
    if (run && d === run[run.length - 1] + 1) run.push(d)
    else runs.push([d])
  }
  return runs
    .flatMap((run) =>
      run.length >= RANGE_MIN
        ? [`${DAYS.short[run[0]]}${RANGE_SEP}${DAYS.short[run[run.length - 1]]}`]
        : run.map((d) => DAYS.short[d]),
    )
    .join(DAY_SEP)
}

export type WhenSummary = {
  /** Text v `.m`: dni („Po · St · Pi“) alebo celé „Po – Št 15:30 · Po · St · Pi 18:00“. */
  when: string
  /** Čas do `.slot-t`, len ak má tréning jediný čas („17:00“). */
  time: string | null
}

/**
 * Text „kedy“ skupiny z jej slotov: sloty zoskupí podľa času, dni v skupine
 * naformátuje cez `formatDays`, skupiny zoradí podľa (prvý deň, čas). Jediný čas → dni a čas
 * zvlášť, inak „dni čas · dni čas“. `whenOverride` z CMS má prednosť. Bez slotov → null.
 * `slots` = aktívny rozvrh (`getActiveSlots`).
 */
export const summary = (
  training: { id: number; whenOverride?: string | null },
  slots: readonly Slot[],
): WhenSummary | null => {
  const override = training.whenOverride?.trim()
  if (override) return { when: override, time: null }

  const byTime = new Map<string, Weekday[]>()
  for (const slot of slots) {
    if (slot.training.id !== training.id) continue
    byTime.set(slot.time, [...(byTime.get(slot.time) ?? []), slot.weekday])
  }
  if (!byTime.size) return null

  const groups = [...byTime]
    .map(([time, days]) => ({ time, first: Math.min(...days), days: formatDays(days) }))
    .sort((a, b) => a.first - b.first || a.time.localeCompare(b.time))

  if (groups.length === 1) return { when: groups[0].days, time: formatTime(groups[0].time) }
  return {
    when: groups.map((g) => `${g.days} ${formatTime(g.time)}`).join(DAY_SEP),
    time: null,
  }
}

/** `summary` v jednom riadku (napr. pre kvíz): „Po · St · Pi 17:00“. */
export const summaryText = (s: WhenSummary | null): string | null =>
  s ? (s.time ? `${s.when} ${s.time}` : s.when) : null

// ---------------------------------------------------------------------------
// Aktuálny týždeň a sviatky
// ---------------------------------------------------------------------------

/** „YYYY-MM-DD“ + n dní (kalendárne, bez vplyvu letného času). */
export const addDays = (day: string, n: number): string => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Dni pondelok … nedeľa týždňa, do ktorého patrí `date` (v Bratislave); index = ISO deň − 1. */
export const weekDays = (date: Date | string = new Date()): string[] => {
  const day = zonedDay(date)
  const monday = addDays(day, 1 - isoWeekday(day))
  return WEEKDAYS.map((d) => addDays(monday, d - 1))
}

export type Closure = { date: string; note?: string | null }

/**
 * Sviatky z `trainings-page.closures` v týždni dňa `date`: ISO deň → poznámky.
 * Prázdna poznámka ostane prázdny reťazec (náhradný text doplní komponent z `copy.ts`).
 */
export const closuresInWeek = (
  closures: readonly Closure[] | null | undefined,
  date: Date | string = new Date(),
): Partial<Record<Weekday, string[]>> => {
  const days = weekDays(date)
  const out: Partial<Record<Weekday, string[]>> = {}
  for (const c of closures ?? []) {
    const i = days.indexOf(zonedDay(c.date))
    if (i < 0) continue
    const wd = (i + 1) as Weekday
    out[wd] = [...(out[wd] ?? []), c.note?.trim() ?? '']
  }
  return out
}
