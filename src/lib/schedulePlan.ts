/**
 * Nový rozvrh od dátumu a jeho zrušenie: čisté funkcie pre dialóg v admine
 * aj endpoint kolekcie `schedule-slots`. Dni sú kalendárne dni v Bratislave („YYYY-MM-DD“).
 */
import { zonedTime } from './firstTraining'
import { addDays, isSlotValidOn, type Slot } from './schedule'

/** Polia termínu, ktoré plán potrebuje (`Slot` z adminu aj surový dokument z endpointu). */
export type PlanSlot = Pick<Slot, 'id' | 'weekday' | 'time' | 'validFrom' | 'validTo'> & {
  training: { id: number }
}

/** Polnoc dňa v Bratislave ako ISO čas (tak ukladá dátumy seed aj výber dňa v admine). */
export const dayToISO = (day: string): string => new Date(zonedTime(day, '00:00')).toISOString()

/**
 * - `not-future`: deň nie je po dnešku (nový rozvrh by zmenil, čo web ukazuje dnes; zrušiť
 *   sa dá len rozvrh, ktorý ešte nezačal),
 * - `upcoming-exists`: pripravovaný rozvrh už existuje (najprv ho uprav alebo zruš),
 * - `later-exists`: po rušenom rozvrhu nasleduje ďalší (zruš najprv ten neskorší),
 * - `nothing`: nie je čo kopírovať / rušiť.
 */
export type PlanError = 'not-future' | 'upcoming-exists' | 'later-exists' | 'nothing'

type Result<T> = { ok: true; plan: T } | { ok: false; error: PlanError }

export type NewSchedulePlan<T extends PlanSlot> = {
  /** Posledný deň starého rozvrhu (D − 1). */
  end: string
  /**
   * Termíny, ktoré platia v deň D − 1 aj D: každý sa skopíruje s „Platné od“ = D (a pôvodným
   * „Platné do“) a pôvodnému sa nastaví „Platné do“ = D − 1. Termín, ktorý končí D − 1 sám,
   * sa nekopíruje.
   */
  source: T[]
}

export const planNewSchedule = <T extends PlanSlot>(
  slots: readonly T[],
  start: string,
  today: string,
): Result<NewSchedulePlan<T>> => {
  if (!(start > today)) return { ok: false, error: 'not-future' }
  if (slots.some((s) => s.validFrom > today)) return { ok: false, error: 'upcoming-exists' }
  const end = addDays(start, -1)
  const source = slots.filter((s) => isSlotValidOn(s, end) && isSlotValidOn(s, start))
  if (source.length === 0) return { ok: false, error: 'nothing' }
  return { ok: true, plan: { end, source } }
}

export type CancelPlan<T extends PlanSlot> = {
  /** Posledný deň platného rozvrhu (D − 1). */
  end: string
  /** Termíny pripravovaného rozvrhu („Platné od“ = D) — zmažú sa, aj ručne pridané. */
  remove: T[]
  /**
   * Termíny, ktoré končia v deň D − 1 a majú v rušenom rozvrhu kópiu (rovnaký deň, čas a
   * tréning): dostanú späť jej koniec. Termín, ktorý končil D − 1 sám (nebol skopírovaný),
   * ostane ukončený.
   */
  reopen: Array<{ slot: T; validTo: string | null }>
}

const sameSlot = (a: PlanSlot, b: PlanSlot) =>
  a.weekday === b.weekday && a.time === b.time && a.training.id === b.training.id

export const planCancel = <T extends PlanSlot>(
  slots: readonly T[],
  start: string,
  today: string,
): Result<CancelPlan<T>> => {
  if (!(start > today)) return { ok: false, error: 'not-future' }
  const remove = slots.filter((s) => s.validFrom === start)
  if (remove.length === 0) return { ok: false, error: 'nothing' }
  // Termíny bez konca by sa inak dostali aj do neskoršieho rozvrhu.
  if (slots.some((s) => s.validFrom > start)) return { ok: false, error: 'later-exists' }
  const end = addDays(start, -1)
  const reopen = slots.flatMap((slot) => {
    if (slot.validTo !== end || slot.validFrom > end) return []
    const copy = remove.find((c) => sameSlot(c, slot))
    return copy ? [{ slot, validTo: copy.validTo }] : []
  })
  return { ok: true, plan: { end, remove, reopen } }
}
