/**
 * Týždenný pohľad na rozvrh v admine (čisté funkcie → unit testy): obdobia rozvrhu,
 * termíny týždňa po dňoch, predvyplnenie nového termínu a uložené zobrazenie.
 * Dni sú kalendárne dni v Bratislave („YYYY-MM-DD“), ako v `src/lib/schedule.ts`.
 */
import {
  addDays,
  isSlotValidOn,
  type Slot,
  slotsByWeekday,
  type Weekday,
  WEEKDAYS,
} from '@/lib/schedule'
import { dayToISO } from '@/lib/schedulePlan'

/**
 * Obdobie rozvrhu: „Platný teraz“ (deň = dnes) alebo pripravovaný rozvrh od budúceho dňa.
 * `until` = posledný deň obdobia, ak po ňom nasleduje ďalšie (deň pred jeho začiatkom).
 */
export type SchedulePeriod = { day: string; upcoming: boolean; until: string | null }

/**
 * Obdobia na prepínanie: vždy dnešné, za ním každý budúci začiatok platnosti („Platné od“
 * po dnešku) — v tom deň začína pripravovaný rozvrh.
 */
export const schedulePeriods = (slots: readonly Slot[], today: string): SchedulePeriod[] => {
  const starts = [...new Set(slots.map((s) => s.validFrom).filter((day) => day > today))].sort()
  const days = [today, ...starts]
  return days.map((day, i) => ({
    day,
    upcoming: i > 0,
    until: i + 1 < days.length ? addDays(days[i + 1], -1) : null,
  }))
}

export type ScheduleDay = { weekday: Weekday; slots: Slot[] }

/** Týždeň rozvrhu platného v daný deň: pondelok … nedeľa, každý deň zoradený. */
export const scheduleWeek = (slots: readonly Slot[], day: string): ScheduleDay[] => {
  const byDay = slotsByWeekday(slots.filter((slot) => isSlotValidOn(slot, day)))
  return WEEKDAYS.map((weekday) => ({ weekday, slots: byDay[weekday] }))
}

/**
 * Predvyplnené polia nového termínu v danom dni a období: platí od začiatku obdobia (pri
 * „Platný teraz“ od dneška) a ak po období nasleduje pripravovaný rozvrh, končí deň pred ním —
 * inak by sa termín objavil aj v ňom.
 */
export const newSlotData = (period: SchedulePeriod, weekday: Weekday) => ({
  weekday: String(weekday),
  validFrom: dayToISO(period.day),
  ...(period.until ? { validTo: dayToISO(period.until) } : {}),
})

/** „1. 2. 2027“ */
export const formatDay = (day: string): string => {
  const [y, m, d] = day.split('-').map(Number)
  return `${d}. ${m}. ${y}`
}

// ---------------------------------------------------------------------------
// Zobrazenie Týždeň / Tabuľka (localStorage cez `safeStorage` z kitu)
// ---------------------------------------------------------------------------

export type ScheduleView = 'week' | 'table'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

const VIEW_KEY = 'gg-schedule-view'

export const readView = (storage: StorageLike | null): ScheduleView => {
  try {
    return storage?.getItem(VIEW_KEY) === 'table' ? 'table' : 'week'
  } catch {
    return 'week'
  }
}

/**
 * Odkaz s filtrom (`?where[...]`, napr. „Termíny rozvrhu · N“ v paneli tréningu) ukáže Tabuľku:
 * Týždeň filtre nepozná. Klik na prepínač platí aj pri filtri (`picked`).
 */
export const isFiltered = (params: Pick<URLSearchParams, 'keys'> | null): boolean =>
  Boolean(params) && [...params!.keys()].some((key) => key === 'where' || key.startsWith('where['))

export const shownView = (
  saved: ScheduleView,
  filtered: boolean,
  picked: ScheduleView | null,
): ScheduleView => (filtered ? (picked ?? 'table') : saved)

export const saveView = (storage: StorageLike | null, view: ScheduleView) => {
  try {
    storage?.setItem(VIEW_KEY, view)
  } catch {
    // plné alebo zablokované úložisko: voľba platí do obnovenia stránky
  }
}
