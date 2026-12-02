/**
 * Prvý tréning: port `slots(who)` z návrhu nad rozvrhom z CMS.
 * Dni aj časy sa počítajú v Europe/Bratislava (vrátane zmeny času), nie v časovej zóne
 * servera či prehliadača. Čisté funkcie — volá ich klient (`first-training/Booking`)
 * aj route handler `.ics`.
 */
import { DAYS, FIRST_TRAINING } from './copy'
import {
  addDays,
  type Audience,
  formatTime,
  isoWeekday,
  isSlotValidOn,
  type Slot,
  TIME_ZONE,
  zonedDay,
} from './schedule'

/** Dni dopredu (d = 0 … 14 ako v návrhu). */
export const LOOKAHEAD_DAYS = 14
/** Termín, ktorý začína o menej než hodinu, sa už neponúkne. */
export const CUTOFF_MINUTES = 60
/** Najviac termínov v kroku 02. */
export const MAX_OPTIONS = 6

/** Slot rozvrhu v rozsahu, ktorý potrebuje prvý tréning (to, čo ide do klienta). */
export type FirstTrainingSlot = Pick<
  Slot,
  'id' | 'weekday' | 'time' | 'validFrom' | 'validTo' | 'excludeFromFirstTraining'
> & {
  training: Pick<Slot['training'], 'name' | 'durationMinutes' | 'firstTrainingAudience' | 'order'>
}

export type FirstTrainingOption = {
  /** Jednoznačný kľúč termínu („2026-11-14-12“). */
  key: string
  slotId: number
  /** Kalendárny deň v Bratislave, „YYYY-MM-DD“. */
  day: string
  /** Začiatok (ms od epochy). */
  start: number
  /** „17:00“ / „9:00“ na zobrazenie. */
  time: string
  name: string
  durationMinutes: number
  /** „Dnes“ / „Zajtra“ / „Pondelok“. */
  dayName: string
  /** „14. 11.“ */
  date: string
  /** Vstupenka: „Pi 14. 11.“ */
  ticketDate: string
  /** „Vidíme sa dnes / zajtra / v pondelok / vo štvrtok …“ */
  dayOn: string
}

// ---------------------------------------------------------------------------
// Čas v Bratislave
// ---------------------------------------------------------------------------

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

const MINUTE = 60_000

type WallClock = { y: number; mo: number; d: number; h: number; mi: number; s: number }

const wallClock = (ms: number): WallClock => {
  const p: Record<string, number> = {}
  for (const part of partsFormatter.formatToParts(new Date(ms))) {
    if (part.type !== 'literal') p[part.type] = Number(part.value)
  }
  return { y: p.year, mo: p.month, d: p.day, h: p.hour, mi: p.minute, s: p.second }
}

/** Posun Bratislavy voči UTC v danom okamihu (ms, +1 h v zime, +2 h v lete). */
const offsetAt = (ms: number): number => {
  const w = wallClock(ms)
  const asUtc = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s)
  return Math.round((asUtc - ms) / MINUTE) * MINUTE
}

/** Okamih (ms) z bratislavského dňa „YYYY-MM-DD“ a času „HH:MM“; ošetrený prechod letného času. */
export const zonedTime = (day: string, time: string): number => {
  const [y, mo, d] = day.split('-').map(Number)
  const [h, mi] = time.split(':').map(Number)
  const wall = Date.UTC(y, mo - 1, d, h, mi)
  const guess = wall - offsetAt(wall)
  // Pri zmene času môže byť posun v cieľovom okamihu iný než v odhade.
  return wall - offsetAt(guess)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Bratislavský dátum a čas okamihu: `{ day: "2026-11-14", time: "17:00:00" }`. */
export const zonedClock = (ms: number): { day: string; time: string } => {
  const w = wallClock(ms)
  return { day: `${w.y}-${pad(w.mo)}-${pad(w.d)}`, time: `${pad(w.h)}:${pad(w.mi)}:${pad(w.s)}` }
}

// ---------------------------------------------------------------------------
// Termíny
// ---------------------------------------------------------------------------

/** Slot, ktorý sa ponúka na prvý tréning pre `who` (audience, bez `excludeFromFirstTraining`). */
export const offersFirstTraining = (slot: FirstTrainingSlot, who?: Audience): boolean =>
  !slot.excludeFromFirstTraining &&
  (who
    ? slot.training.firstTrainingAudience.includes(who)
    : slot.training.firstTrainingAudience.length > 0)

/** Rozvrh zúžený na sloty prvého tréningu a polia, ktoré potrebuje klient. */
export const toFirstTrainingSlots = (slots: readonly Slot[]): FirstTrainingSlot[] =>
  slots
    .filter((s) => offersFirstTraining(s))
    .map((s) => ({
      id: s.id,
      weekday: s.weekday,
      time: s.time,
      validFrom: s.validFrom,
      validTo: s.validTo,
      excludeFromFirstTraining: s.excludeFromFirstTraining,
      training: {
        name: s.training.name,
        durationMinutes: s.training.durationMinutes,
        firstTrainingAudience: s.training.firstTrainingAudience,
        order: s.training.order,
      },
    }))

/** „14. 11.“ */
export const formatShortDate = (day: string): string => {
  const [, mo, d] = day.split('-').map(Number)
  return `${d}. ${mo}.`
}

const option = (slot: FirstTrainingSlot, day: string, offset: number): FirstTrainingOption => {
  const wd = isoWeekday(day)
  const date = formatShortDate(day)
  return {
    key: `${day}-${slot.id}`,
    slotId: slot.id,
    day,
    start: zonedTime(day, slot.time),
    time: formatTime(slot.time),
    name: slot.training.name,
    durationMinutes: slot.training.durationMinutes,
    dayName:
      offset === 0 ? FIRST_TRAINING.today : offset === 1 ? FIRST_TRAINING.tomorrow : DAYS.full[wd],
    date,
    ticketDate: `${DAYS.short[wd]} ${date}`,
    dayOn:
      offset === 0
        ? FIRST_TRAINING.todayOn
        : offset === 1
          ? FIRST_TRAINING.tomorrowOn
          : DAYS.on[wd],
  }
}

/** Poradie v rámci dňa ako `compareSlots` v schedule.ts (čas, poradie tréningu, názov). */
const bySlotOrder = (a: FirstTrainingSlot, b: FirstTrainingSlot) =>
  a.time.localeCompare(b.time) ||
  a.training.order - b.training.order ||
  a.training.name.localeCompare(b.training.name, 'sk')

/**
 * Najbližšie termíny prvého tréningu (návrh `slots(who)`): dni 0 … 14 od dneška
 * v Bratislave, v rámci dňa podľa času; slot musí byť pre `who`, platný v daný deň a nesmie
 * byť vylúčený; preskočí dni z `closures` a termíny, ktoré začínajú o menej než 60 min.
 * Najviac 6.
 */
export const upcoming = (
  slots: readonly FirstTrainingSlot[],
  who: Audience,
  closures: Iterable<string> = [],
  now: Date | number = Date.now(),
): FirstTrainingOption[] => {
  const nowMs = typeof now === 'number' ? now : now.getTime()
  const closed = new Set(closures)
  const candidates = slots.filter((s) => offersFirstTraining(s, who)).sort(bySlotOrder)
  const today = zonedDay(new Date(nowMs))
  const out: FirstTrainingOption[] = []
  for (let d = 0; d <= LOOKAHEAD_DAYS && out.length < MAX_OPTIONS; d++) {
    const day = addDays(today, d)
    if (closed.has(day)) continue
    const wd = isoWeekday(day)
    for (const slot of candidates) {
      if (out.length >= MAX_OPTIONS) break
      if (slot.weekday !== wd || !isSlotValidOn(slot, day)) continue
      const opt = option(slot, day, d)
      if (opt.start - nowMs < CUTOFF_MINUTES * MINUTE) continue
      out.push(opt)
    }
  }
  return out
}

/** Počet dní medzi dvoma „YYYY-MM-DD“ (b − a). */
const dayDiff = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000)

/**
 * Overí termín `slotId` v deň `day` proti rozvrhu (pre `.ics`): slot prvého tréningu, správny
 * deň v týždni, platný v ten deň, nie sviatok, v okne dnes − 1 … dnes + 15 (tolerancia pre
 * stránku otvorenú cez polnoc). Inak null.
 */
export const findOption = (
  slots: readonly FirstTrainingSlot[],
  slotId: number,
  day: string,
  closures: Iterable<string> = [],
  now: Date | number = Date.now(),
): FirstTrainingOption | null => {
  const slot = slots.find((s) => s.id === slotId)
  if (!slot || !offersFirstTraining(slot)) return null
  if (isoWeekday(day) !== slot.weekday || !isSlotValidOn(slot, day)) return null
  if (new Set(closures).has(day)) return null
  const offset = dayDiff(zonedDay(new Date(now)), day)
  if (offset < -1 || offset > LOOKAHEAD_DAYS + 1) return null
  return option(slot, day, offset)
}

/** „Vidíme sa {den}.“ → „Vidíme sa zajtra.“ */
export const doneTitle = (template: string, opt: Pick<FirstTrainingOption, 'dayOn'>): string =>
  template.replaceAll(FIRST_TRAINING.dayToken, opt.dayOn)
