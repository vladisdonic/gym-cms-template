/**
 * Model rozvrhu `/treningy`: čisté funkcie, aby ich zdieľal
 * server (prvé vykreslenie) aj `trainings/Timetable` (klient) a dali sa testovať.
 */
import { CATEGORY_LABELS, DAYS, type TimetableFilter, TRAINING_FORMS, TRAININGS_PAGE } from './copy'
import {
  type Closure,
  closuresInWeek,
  formatTime,
  getActiveSlots,
  isoWeekday,
  plural,
  type Slot,
  slotsByWeekday,
  TIME_ZONE,
  WEEKDAYS,
  type Weekday,
  zonedDay,
} from './schedule'

const T = TRAININGS_PAGE.timetable

export type TimetableSlot = {
  id: number
  time: string
  name: string
  category: Slot['training']['category']
  catLabel: string
  /** `is-hit` / `is-dim` pri aktívnom filtri, inak null. */
  state: 'hit' | 'dim' | null
}

export type TimetableDay = {
  weekday: Weekday
  short: string
  full: string
  count: string
  slots: TimetableSlot[]
  /** Poznámky k sviatkom v aktuálnom týždni. */
  notes: string[]
}

export type TimetableModel = { days: TimetableDay[]; total: number; hits: number; shown: string }

export const buildTimetable = (
  allSlots: readonly Slot[],
  closures: readonly Closure[] | null | undefined,
  filter: TimetableFilter,
  today: string,
): TimetableModel => {
  const byDay = slotsByWeekday(getActiveSlots(allSlots, today))
  const notes = closuresInWeek(closures, today)
  let total = 0
  let hits = 0
  const days = WEEKDAYS.map((weekday): TimetableDay => {
    const slots = byDay[weekday].map((s): TimetableSlot => {
      const hit = filter === 'all' || s.training.category === filter
      total += 1
      if (hit) hits += 1
      return {
        id: s.id,
        time: formatTime(s.time),
        name: s.training.name,
        category: s.training.category,
        catLabel: CATEGORY_LABELS[s.training.category],
        state: filter === 'all' ? null : hit ? 'hit' : 'dim',
      }
    })
    return {
      weekday,
      short: DAYS.short[weekday],
      full: DAYS.full[weekday],
      count: slots.length ? `${slots.length}${T.times}` : T.none,
      slots,
      notes: (notes[weekday] ?? []).map((n) => n || T.closed),
    }
  })
  const shown =
    filter === 'all'
      ? `${total} ${plural(total, TRAINING_FORMS)} ${TRAININGS_PAGE.stats.weekly}`
      : `${hits} ${T.of} ${total} ${plural(total, T.ofForms)}`
  return { days, total, hits, shown }
}

/** Dnešný ISO deň v Bratislave. */
export const todayWeekday = (date: Date = new Date()): Weekday => isoWeekday(zonedDay(date))

/**
 * Inline skript do `<head>`: pred prvým vykreslením nastaví `<html data-dow="1–7">`
 * na dnešný deň v Bratislave, aby CSS ukázalo na mobile správny deň rozvrhu bez bliknutia.
 * React ho nevykresľuje v klientovi (root layout), preto nevzniká hydration mismatch.
 */
export const DOW_SCRIPT = `try{var w=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(new Intl.DateTimeFormat('en-US',{timeZone:${JSON.stringify(TIME_ZONE)},weekday:'short'}).format(new Date()));if(w>=0)document.documentElement.setAttribute('data-dow',String(w+1))}catch(e){}`
