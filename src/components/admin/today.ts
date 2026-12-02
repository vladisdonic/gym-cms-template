/**
 * Dáta widgetu „Dnes v rozvrhu“ (čistá funkcia → unit test). Deň aj čas sú v Bratislave.
 */
import { zonedClock, zonedTime } from '@/lib/firstTraining'
import {
  type Closure,
  getActiveSlots,
  isoWeekday,
  type Slot,
  type Weekday,
  zonedDay,
} from '@/lib/schedule'

const MINUTE = 60_000

export type TodayRow = {
  slot: Slot
  /** `current` = práve prebieha, `past` = už skončil. */
  state?: 'current' | 'past'
}

export type TodaySchedule = {
  day: string
  weekday: Weekday
  /** Deň bez tréningu (`trainings-page.closures`), `note` môže byť prázdna. */
  closure: { note: string | null } | null
  rows: TodayRow[]
}

export const todaySchedule = (
  slots: readonly Slot[],
  now: Date,
  closures: readonly Closure[] = [],
): TodaySchedule => {
  const { day } = zonedClock(now.getTime())
  const weekday = isoWeekday(day)
  const closed = closures.find((c) => zonedDay(c.date) === day)

  if (closed) return { day, weekday, closure: { note: closed.note?.trim() || null }, rows: [] }

  const rows = getActiveSlots(slots, day)
    .filter((slot) => slot.weekday === weekday)
    .map((slot): TodayRow => {
      const start = zonedTime(day, slot.time)
      const end = start + slot.training.durationMinutes * MINUTE
      const t = now.getTime()
      if (t >= end) return { slot, state: 'past' }
      if (t >= start) return { slot, state: 'current' }
      return { slot }
    })

  return { day, weekday, closure: null, rows }
}
