'use client'

import React, { useMemo, useState, useSyncExternalStore } from 'react'

import { Opt } from '@/components/ui/Opt'
import { type TimetableFilter, TRAININGS_PAGE } from '@/lib/copy'
import { type Closure, isoWeekday, type Slot, type Weekday, zonedDay } from '@/lib/schedule'
import { buildTimetable } from '@/lib/timetable'

const T = TRAININGS_PAGE.timetable
const noopSubscribe = () => () => {}

type Props = {
  /** Celý rozvrh so všetkými platnosťami — aktívny sa vyberá podľa dnešného dňa (7.1). */
  slots: Slot[]
  closures: Closure[]
  /** Deň vykreslenia na serveri („YYYY-MM-DD“) — prvé vykreslenie v klientovi je zhodné. */
  renderDay: string
}

/**
 * 02 Rozvrh: filtre kategórií, taby dní (mobil) a týždeň.
 * Pred hydratáciou ukáže dnešný deň CSS podľa `<html data-dow>` (DOW_SCRIPT); po nej
 * ho prevezme React stav. Dnešok sa číta cez useSyncExternalStore → bez hydration mismatch.
 */
export function Timetable({ slots, closures, renderDay }: Props) {
  const [filter, setFilter] = useState<TimetableFilter>('all')
  const [picked, setPicked] = useState<Weekday | null>(null)
  const today = useSyncExternalStore(
    noopSubscribe,
    () => zonedDay(new Date()),
    () => renderDay,
  )
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
  const todayDow = hydrated ? isoWeekday(today) : null
  const selected = picked ?? todayDow
  const model = useMemo(
    () => buildTimetable(slots, closures, filter, today),
    [slots, closures, filter, today],
  )

  return (
    <>
      <div className="tt-bar">
        <div className="tt-filters" role="group" aria-label={T.filtersLabel}>
          {T.filters.map((f) => (
            <Opt key={f.id} on={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </Opt>
          ))}
        </div>
        <p className="m" aria-live="polite">
          {model.shown}
        </p>
      </div>
      <div className="tt-days" role="group" aria-label={T.daysLabel}>
        {model.days.map((d) => (
          <Opt
            key={d.weekday}
            on={selected === d.weekday}
            data-dow={d.weekday}
            onClick={() => setPicked(d.weekday)}
          >
            {d.short}
          </Opt>
        ))}
      </div>
      <div className={selected === null ? 'tt is-auto' : 'tt'}>
        {model.days.map((d) => (
          <div
            key={d.weekday}
            className={[
              'day',
              selected === d.weekday && 'is-sel',
              todayDow === d.weekday && 'is-today',
            ]
              .filter(Boolean)
              .join(' ')}
            data-dow={d.weekday}
          >
            <div className="day-h">
              <span className="d fs-d30">{d.full}</span>
              <span className="m">{d.count}</span>
            </div>
            {d.notes.map((note, i) => (
              <p key={i} className="m day-note">
                {note}
              </p>
            ))}
            {d.slots.map((s) => (
              <div
                key={s.id}
                className={s.state ? `slot is-${s.state}` : 'slot'}
                data-cat={s.category}
              >
                <span className="slot-t">{s.time}</span>
                <span className="slot-n">{s.name}</span>
                <span className="m slot-c">{s.catLabel}</span>
              </div>
            ))}
            {!d.slots.length && (
              <div className="day-none">
                <span className="m">{T.empty}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
