'use client'

import { useConfig } from '@payloadcms/ui'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { ADMIN } from '@/lib/copy'
import { addDays, plural, type Slot } from '@/lib/schedule'
import { planCancel, planNewSchedule } from '@/lib/schedulePlan'

import { formatDay } from './model'

const T = ADMIN.schedule

/** „28 termínov“ */
const slotsCount = (n: number) => `${n} ${plural(n, T.slotForms)}`

/** Doplní tokeny `{start}`, `{end}`, `{count}`, `{reopen}` v texte z `copy.ts` (neznámy ostane viditeľný). */
const fill = (text: string, vars: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (token, key: string) => vars[key] ?? token)

/** Prvý deň budúceho mesiaca (rozvrhy sa menia zvyčajne od začiatku mesiaca). */
const nextMonthStart = (today: string) => {
  const [y, m] = today.split('-').map(Number)
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
}

type Props = {
  mode: 'new' | 'cancel'
  slots: Slot[]
  /** Termíny bez tréningu (nie sú v `slots`, nový rozvrh ich nekopíruje). */
  skipped: number
  today: string
  /** Začiatok vybraného obdobia: pri zrušení rušený rozvrh (nový rozvrh si dátum vyberá sám). */
  start: string
  onDone: (start: string) => void
  onClose: () => void
}

/**
 * Dialóg „Nový rozvrh od dátumu“ / „Zrušiť pripravovaný rozvrh“ (vzhľad dialógu publikovania
 * z kitu). Súhrn počíta rovnaký plán ako server (`src/lib/schedulePlan.ts`); server ho
 * prepočíta znova a zapíše v jednej transakcii.
 */
export function ScheduleDialog({
  mode,
  slots,
  skipped,
  today,
  start: periodStart,
  onDone,
  onClose,
}: Props) {
  const { config } = useConfig()
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [start, setStart] = useState(mode === 'cancel' ? periodStart : nextMonthStart(today))
  const [pending, setPending] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  useEffect(() => {
    const el = dialog.current
    if (el && !el.open) el.showModal()
  }, [])

  const texts = mode === 'new' ? T.newSchedule : T.cancelSchedule

  const summary = useMemo((): { ok: true; lines: string[] } | { ok: false; error: string } => {
    if (!start) return { ok: false, error: T.errors.date }
    if (mode === 'new') {
      const result = planNewSchedule(slots, start, today)
      if (!result.ok) return { ok: false, error: T.errors[result.error] }
      const vars = {
        start: formatDay(start),
        end: formatDay(result.plan.end),
        count: slotsCount(result.plan.source.length),
      }
      return {
        ok: true,
        lines: [
          fill(T.newSchedule.summary, vars),
          fill(T.newSchedule.then, vars),
          ...(skipped > 0 ? [fill(T.newSchedule.skipped, { skipped: slotsCount(skipped) })] : []),
        ],
      }
    }
    const result = planCancel(slots, start, today)
    if (!result.ok) return { ok: false, error: T.errors[result.error] }
    const vars = {
      start: formatDay(start),
      end: formatDay(result.plan.end),
      count: slotsCount(result.plan.remove.length),
      reopen: slotsCount(result.plan.reopen.length),
    }
    return {
      ok: true,
      lines: [
        fill(T.cancelSchedule.summary, vars),
        ...(result.plan.reopen.length > 0 ? [fill(T.cancelSchedule.reopen, vars)] : []),
        T.cancelSchedule.irreversible,
      ],
    }
  }, [mode, skipped, slots, start, today])

  const submit = async () => {
    if (!summary.ok || pending) return
    setPending(true)
    setServerError(null)
    try {
      const path = mode === 'new' ? 'new-schedule' : 'cancel-schedule'
      const res = await fetch(`${config.routes.api}/schedule-slots/${path}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start }),
      })
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setServerError(body.error ?? T.errors.failed)
        return
      }
      dialog.current?.close()
      onDone(start)
    } catch {
      setServerError(T.errors.failed)
    } finally {
      setPending(false)
    }
  }

  const error = serverError ?? (summary.ok ? null : summary.error)

  return (
    <dialog
      ref={dialog}
      className="kit-publish gg-schedule-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className="kit-publish__card">
        <div className="kit-publish__head">
          <div className="kit-publish__titles">
            <h2 id={titleId} className="kit-publish__title">
              {texts.title}
            </h2>
            {mode === 'cancel' && (
              <span className="kit-publish__subtitle">{`${T.from} ${formatDay(start)}`}</span>
            )}
          </div>
          <button
            type="button"
            className="kit-publish__close"
            aria-label={T.close}
            onClick={() => dialog.current?.close()}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        <div className="kit-publish__body gg-schedule-dialog__body">
          {mode === 'new' && (
            <label className="gg-schedule-dialog__field">
              <span>{T.newSchedule.date}</span>
              <input
                type="date"
                value={start}
                min={addDays(today, 1)}
                onChange={(event) => {
                  setStart(event.target.value)
                  setServerError(null)
                }}
              />
            </label>
          )}
          {summary.ok &&
            summary.lines.map((line) => (
              <p key={line} className="gg-schedule-dialog__line">
                {line}
              </p>
            ))}
          {error && (
            <p className="gg-schedule-dialog__error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="kit-publish__foot">
          <button
            type="button"
            className="kit-publish__cancel"
            onClick={() => dialog.current?.close()}
          >
            {T.cancel}
          </button>
          <button
            type="button"
            className={
              mode === 'cancel'
                ? 'kit-publish__confirm gg-schedule-dialog__danger'
                : 'kit-publish__confirm'
            }
            disabled={!summary.ok || pending}
            onClick={() => void submit()}
          >
            {texts.confirm}
          </button>
        </div>
      </div>
    </dialog>
  )
}
