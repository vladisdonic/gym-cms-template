'use client'

import { DefaultListView, useListDrawerContext } from '@payloadcms/ui'
import { RowActionsLayer, safeStorage, Segment } from '@gym-cms/admin-kit/client'
import { useRouter, useSearchParams } from 'next/navigation'
import type { ListViewClientProps } from 'payload'
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'

import { ADMIN } from '@/lib/copy'
import type { Slot } from '@/lib/schedule'

import {
  formatDay,
  isFiltered,
  readView,
  saveView,
  shownView,
  type ScheduleView as View,
  schedulePeriods,
} from './model'
import { ScheduleDialog } from './ScheduleDialog'
import { ScheduleWeek } from './ScheduleWeek'

import '@/styles/admin-schedule.css'

type Props = ListViewClientProps & {
  slots: Slot[]
  /** Termíny, ktoré sa v týždni neukážu (bez tréningu) — dialóg na ne upozorní. */
  skipped: number
  today: string
}

const T = ADMIN.schedule
/** Zmena zobrazenia v tomto okne (udalosť `storage` chodí len z iných okien). */
const VIEW_EVENT = 'gg:schedule-view'

const subscribe = (onChange: () => void) => {
  window.addEventListener(VIEW_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(VIEW_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

/**
 * Prepínač Týždeň / Tabuľka a obdobia rozvrhu nad zoznamom Payloadu. V režime Týždeň je pod
 * prepínačom mriežka dní; tabuľka, hľadanie, stĺpce, filtre a stránkovanie Payloadu sú vtedy
 * skryté (src/styles/admin-schedule.css). V drawri výberu (relationship) ostáva obyčajná tabuľka.
 */
export function ScheduleView({ slots, skipped, today, ...listProps }: Props) {
  const { isInDrawer } = useListDrawerContext()

  const saved = useSyncExternalStore(
    subscribe,
    () => readView(safeStorage()),
    () => 'week' as const,
  )
  // Odkaz s filtrom otvorí Tabuľku (Týždeň filter ignoruje), kým používateľ neprepne sám.
  const filtered = isFiltered(useSearchParams())
  const [chosenView, setChosenView] = useState<View | null>(null)
  const view = shownView(saved, filtered, chosenView)
  const setView = useCallback(
    (next: View) => {
      saveView(safeStorage(), next)
      setChosenView(next)
      window.dispatchEvent(new Event(VIEW_EVENT))
    },
    [setChosenView],
  )

  const periods = useMemo(() => schedulePeriods(slots, today), [slots, today])
  const [picked, setPicked] = useState<string | null>(null)
  // Po zmene dát (napr. zmazaný pripravovaný rozvrh) môže vybrané obdobie zmiznúť.
  const period = periods.find((p) => p.day === picked) ?? periods[0]

  const router = useRouter()
  const [dialog, setDialog] = useState<'new' | 'cancel' | null>(null)
  const canCreate = Boolean(listProps.hasCreatePermission)
  const canCancel = Boolean(listProps.hasDeletePermission) && period.upcoming

  if (isInDrawer) return <DefaultListView {...listProps} />

  return (
    <div className="kit-list gg-schedule-list" data-view={view}>
      <DefaultListView
        {...listProps}
        // Menu „⋯“ na riadku len v Tabuľke; Týždeň tabuľku skrýva.
        Table={
          view === 'table' ? (
            <RowActionsLayer
              collection={listProps.collectionSlug}
              canCreate={canCreate}
              canDelete={Boolean(listProps.hasDeletePermission)}
            >
              {listProps.Table}
            </RowActionsLayer>
          ) : (
            listProps.Table
          )
        }
        BeforeListTable={
          <>
            {listProps.BeforeListTable}
            <div className="kit-list-toolbar">
              <Segment<View>
                label={T.view}
                value={view}
                onChange={setView}
                options={[
                  { value: 'week', label: T.week },
                  { value: 'table', label: T.table },
                ]}
              />

              {view === 'week' && periods.length > 1 && (
                <>
                  <span className="kit-list-toolbar__sep" aria-hidden="true" />
                  <div className="kit-chips" role="group" aria-label={T.periods}>
                    {periods.map((p) => (
                      <button
                        key={p.day}
                        type="button"
                        className="kit-chip"
                        aria-pressed={p.day === period.day}
                        onClick={() => setPicked(p.day)}
                      >
                        {p.upcoming ? `${T.from} ${formatDay(p.day)}` : T.now}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {view === 'week' && (canCreate || canCancel) && (
                <div className="gg-schedule-actions">
                  {canCancel && (
                    <button
                      type="button"
                      className="gg-schedule-action"
                      onClick={() => setDialog('cancel')}
                    >
                      {T.cancelSchedule.title}
                    </button>
                  )}
                  {canCreate && (
                    <button
                      type="button"
                      className="gg-schedule-action"
                      onClick={() => setDialog('new')}
                    >
                      <span aria-hidden="true">+</span> {T.newSchedule.title}
                    </button>
                  )}
                </div>
              )}
            </div>
            {/* Mriežka nezávisí od dotazu zoznamu: pri hľadaní bez výsledkov by Payload namiesto
                `Table` vykreslil „Bez výsledkov“. Tabuľku a stránkovanie v Týždni skryje CSS. */}
            {view === 'week' && (
              <ScheduleWeek slots={slots} period={period} today={today} canCreate={canCreate} />
            )}
          </>
        }
      />
      {/* Mimo zoznamu: priame deti mriežky zoznamu majú z kitu `margin: 0` (dialóg by nebol v strede). */}
      {dialog && (
        <ScheduleDialog
          mode={dialog}
          slots={slots}
          skipped={skipped}
          today={today}
          start={period.day}
          onClose={() => setDialog(null)}
          onDone={(start) => {
            setPicked(dialog === 'new' ? start : null)
            router.refresh()
          }}
        />
      )}
    </div>
  )
}
