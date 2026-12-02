'use client'

import { useDocumentDrawer } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { ADMIN, CATEGORY_LABELS, DAYS } from '@/lib/copy'
import {
  formatTrainingsCount,
  isoWeekday,
  type Slot,
  TRAINING_CATEGORY_COLORS,
} from '@/lib/schedule'

import { newSlotData, scheduleWeek, type SchedulePeriod } from './model'

const T = ADMIN.schedule
const COLLECTION = 'schedule-slots'

type Props = {
  slots: Slot[]
  period: SchedulePeriod
  today: string
  canCreate: boolean
}

/** Otvorený drawer: úprava termínu (`id`) alebo nový termín s predvyplnenými poliami. */
type Editing = { key: string; id?: number; initialData?: Record<string, unknown> }

/**
 * Mriežka týždňa (stĺpec = deň, karty podľa času). Klik na kartu otvorí úpravu termínu
 * v drawri Payloadu, „Pridať termín“ nový termín s dňom a platnosťou vybraného obdobia.
 * Po uložení alebo zmazaní sa zoznam načíta znova (`router.refresh`).
 */
export function ScheduleWeek({ slots, period, today, canCreate }: Props) {
  const router = useRouter()
  const week = useMemo(() => scheduleWeek(slots, period.day), [slots, period.day])
  const todayWeekday = period.upcoming ? null : isoWeekday(today)
  const [editing, setEditing] = useState<Editing | null>(null)

  const done = useCallback(
    (changed: boolean) => {
      setEditing(null)
      if (changed) router.refresh()
    },
    [router],
  )

  return (
    <div className="gg-week">
      {week.map(({ weekday, slots: daySlots }) => (
        <section
          key={weekday}
          className="gg-week__day"
          aria-labelledby={`gg-week-day-${weekday}`}
          data-today={weekday === todayWeekday || undefined}
        >
          <header className="gg-week__head">
            <h2 id={`gg-week-day-${weekday}`} className="gg-week__name">
              {DAYS.full[weekday]}
              {weekday === todayWeekday && <span className="gg-week__today">{T.today}</span>}
            </h2>
            <span className="gg-week__count">
              {daySlots.length > 0 ? formatTrainingsCount(daySlots.length) : T.emptyDay}
            </span>
          </header>

          <ul className="gg-week__slots">
            {daySlots.map((slot) => (
              <li key={slot.id}>
                <SlotCard
                  slot={slot}
                  onOpen={() => setEditing({ key: `edit-${slot.id}`, id: slot.id })}
                />
              </li>
            ))}
          </ul>

          {canCreate && (
            <button
              type="button"
              className="gg-week__add"
              aria-label={`${T.add} · ${DAYS.full[weekday]}`}
              onClick={() =>
                setEditing({
                  key: `new-${weekday}-${period.day}`,
                  initialData: newSlotData(period, weekday),
                })
              }
            >
              <span aria-hidden="true">+</span> {T.add}
            </button>
          )}
        </section>
      ))}

      {editing && (
        <SlotDrawer
          key={editing.key}
          id={editing.id}
          initialData={editing.initialData}
          onDone={done}
        />
      )}
    </div>
  )
}

function SlotCard({ slot, onOpen }: { slot: Slot; onOpen: () => void }) {
  const category = slot.training.category
  return (
    <button type="button" className="gg-slot" onClick={onOpen}>
      <span className="gg-slot__time">{slot.time}</span>
      <span className="gg-slot__name">{slot.training.name}</span>
      <span className="gg-slot__meta">
        <span className={`kit-pill kit-pill--${TRAINING_CATEGORY_COLORS[category]}`}>
          {CATEGORY_LABELS[category]}
        </span>
        <span className={slot.trainerName ? 'gg-slot__trainer' : 'gg-slot__trainer is-empty'}>
          {slot.trainerName ?? T.noTrainer}
        </span>
      </span>
      {slot.note && <span className="gg-slot__note">{slot.note}</span>}
    </button>
  )
}

/**
 * Drawer úpravy Payloadu: otvorí sa hneď po vykreslení. Po uložení alebo zmazaní sa zavrie
 * a zoznam obnoví; zavretie bez zmeny len upratá stav.
 */
function SlotDrawer({
  id,
  initialData,
  onDone,
}: {
  id?: number
  initialData?: Record<string, unknown>
  onDone: (changed: boolean) => void
}) {
  const [Drawer, , { closeDrawer, isDrawerOpen, openDrawer }] = useDocumentDrawer({
    collectionSlug: COLLECTION,
    id,
  })
  const wasOpen = useRef(false)
  const changed = useRef(false)

  useEffect(() => {
    openDrawer()
  }, [openDrawer])

  useEffect(() => {
    if (isDrawerOpen) wasOpen.current = true
    else if (wasOpen.current) onDone(changed.current)
  }, [isDrawerOpen, onDone])

  const finish = () => {
    changed.current = true
    closeDrawer()
  }

  // Bez presmerovania po vytvorení (zmazanie a duplikát v drawri nepresmerúvajú ani bez neho).
  return (
    <Drawer
      initialData={initialData}
      onSave={finish}
      onDelete={finish}
      redirectAfterCreate={false}
    />
  )
}
