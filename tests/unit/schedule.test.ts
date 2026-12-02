import { describe, expect, it } from 'vitest'

import {
  closureDays,
  formatTime,
  formatTrainingsCount,
  getActiveSlots,
  isoWeekday,
  normalizeTime,
  plural,
  type Slot,
  slotLabel,
  slotsByWeekday,
  toSlot,
  trainingsWord,
  type Weekday,
  weekTotals,
  zonedDay,
} from '@/lib/schedule'
import type { ScheduleSlot, Training } from '@/payload-types'

import { SLOTS, TRAININGS } from '../../scripts/seed/content'

/** Rozvrh zo seedu (= prototyp) ako `Slot[]`. */
const seedSlots = (validFrom = '2026-09-01', validTo: string | null = null): Slot[] =>
  SLOTS.map((s, i) => {
    const t = TRAININGS.find((tr) => tr.name === s.training)!
    return {
      id: i + 1,
      weekday: s.weekday as Weekday,
      time: s.time,
      training: {
        id: TRAININGS.indexOf(t) + 1,
        name: t.name,
        slug: t.slug,
        category: t.category,
        durationMinutes: t.durationMinutes,
        firstTrainingAudience: t.firstTrainingAudience ?? [],
        order: t.order ?? 0,
      },
      trainerName: null,
      validFrom,
      validTo,
      excludeFromFirstTraining: Boolean(s.exclude),
      note: null,
    }
  })

describe('čas', () => {
  it.each([
    ['7:00', '07:00'],
    ['07:00', '07:00'],
    [' 18:30 ', '18:30'],
    ['23:59', '23:59'],
    ['24:00', null],
    ['7:60', null],
    ['7.00', null],
    ['', null],
  ])('normalizeTime(%j) → %j', (input, expected) => {
    expect(normalizeTime(input)).toBe(expected)
  })

  it('formatTime zobrazí čas ako v prototype', () => {
    expect(formatTime('07:00')).toBe('7:00')
    expect(formatTime('09:00')).toBe('9:00')
    expect(formatTime('17:30')).toBe('17:30')
  })
})

describe('dni v Europe/Bratislava', () => {
  it.each([
    ['2026-09-01', '2026-09-01'],
    // polnoc v Bratislave uložená adminom v UTC (letný čas, +02:00)
    ['2026-08-31T22:00:00.000Z', '2026-09-01'],
    // noc zmeny času 25. 10. 2026 (CEST → CET o 03:00)
    ['2026-10-24T22:00:00.000Z', '2026-10-25'],
    ['2026-10-25T22:59:00.000Z', '2026-10-25'],
    ['2026-10-25T23:00:00.000Z', '2026-10-26'],
    // zimný čas (+01:00)
    ['2026-11-30T23:00:00.000Z', '2026-12-01'],
  ])('zonedDay(%s) → %s', (input, expected) => {
    expect(zonedDay(input)).toBe(expected)
  })

  it('zonedDay prijme aj Date', () => {
    expect(zonedDay(new Date('2026-11-12T23:30:00Z'))).toBe('2026-11-13')
  })

  it('isoWeekday: pondelok = 1 … nedeľa = 7', () => {
    expect(isoWeekday('2026-09-01')).toBe(2) // utorok
    expect(isoWeekday('2026-11-09')).toBe(1)
    expect(isoWeekday('2026-11-15')).toBe(7)
  })

  it('closureDays prevedie dátumy z CMS na dni', () => {
    const days = closureDays([{ date: '2026-12-23T23:00:00.000Z' }, { date: '2026-12-25' }])
    expect([...days]).toEqual(['2026-12-24', '2026-12-25'])
    expect(closureDays(null).size).toBe(0)
  })
})

describe('getActiveSlots', () => {
  const old = seedSlots('2025-09-01', '2026-08-31').map((s) => ({ ...s, id: s.id + 100 }))
  const current = seedSlots('2026-09-01')
  const all = [...old, ...current]

  it('vráti len rozvrh platný v daný deň', () => {
    expect(getActiveSlots(all, '2026-08-31').every((s) => s.id > 100)).toBe(true)
    expect(getActiveSlots(all, '2026-09-01').every((s) => s.id <= 100)).toBe(true)
    expect(getActiveSlots(all, '2026-09-01')).toHaveLength(28)
    expect(getActiveSlots(all, '2025-08-31')).toHaveLength(0)
  })

  it('deň určuje Bratislava, nie UTC', () => {
    // 31. 8. 22:30 UTC = 1. 9. 00:30 v Bratislave → nový rozvrh
    expect(getActiveSlots(all, new Date('2026-08-31T22:30:00Z'))[0].id).toBeLessThanOrEqual(100)
  })

  it('zoradí po dňoch a časoch', () => {
    const active = getActiveSlots(current, '2026-11-12')
    expect(active.slice(0, 6).map((s) => `${formatTime(s.time)} ${s.training.name}`)).toEqual([
      '7:00 Ranný Mix',
      '15:30 Thailand Mix',
      '16:30 Deti 10 – 12 rokov',
      '17:00 Kurz pre začiatočníkov',
      '17:00 Thai Fight',
      '18:00 Thailand Mix',
    ])
    expect(active.at(-1)?.weekday).toBe(7)
  })
})

describe('weekTotals a dni', () => {
  it('rozvrh od 09/2026: 28 tréningov, 8 skupín, prvý o 7:00', () => {
    expect(weekTotals(getActiveSlots(seedSlots(), '2026-11-12'))).toEqual({
      total: 28,
      groups: 8,
      earliest: '7:00',
    })
  })

  it('prázdny rozvrh', () => {
    expect(weekTotals([])).toEqual({ total: 0, groups: 0, earliest: null })
  })

  it('slotsByWeekday: počty po dňoch ako v prototype (sobota bez tréningu)', () => {
    const byDay = slotsByWeekday(seedSlots())
    expect(Object.values(byDay).map((d) => d.length)).toEqual([6, 6, 6, 6, 3, 0, 1])
  })
})

describe('skloňovanie', () => {
  it.each([
    [0, 'tréningov'],
    [1, 'tréning'],
    [2, 'tréningy'],
    [3, 'tréningy'],
    [4, 'tréningy'],
    [5, 'tréningov'],
    [11, 'tréningov'],
    [21, 'tréningov'],
    [22, 'tréningov'],
    [28, 'tréningov'],
  ])('%i %s', (n, word) => {
    expect(trainingsWord(n)).toBe(word)
  })

  it('formatTrainingsCount', () => {
    expect(formatTrainingsCount(28)).toBe('28 tréningov')
    expect(formatTrainingsCount(1)).toBe('1 tréning')
    expect(formatTrainingsCount(3)).toBe('3 tréningy')
  })

  it('plural je všeobecný', () => {
    expect(plural(2, ['skupina', 'skupiny', 'skupín'])).toBe('skupiny')
    expect(plural(8, ['skupina', 'skupiny', 'skupín'])).toBe('skupín')
  })
})

describe('Payload dokument → Slot', () => {
  const training = {
    id: 3,
    name: 'Ranný Mix',
    slug: 'vlado-mix',
    category: 'mix',
    durationMinutes: 60,
    order: 3,
    firstTrainingAudience: ['adult'],
    updatedAt: '',
    createdAt: '',
  } satisfies Training

  const doc = {
    id: 1,
    weekday: '1',
    time: '07:00',
    training,
    validFrom: '2026-08-31T22:00:00.000Z',
    validTo: null,
    excludeFromFirstTraining: true,
    updatedAt: '',
    createdAt: '',
  } satisfies ScheduleSlot

  it('normalizuje deň, čas a platnosť', () => {
    expect(toSlot(doc)).toMatchObject({
      weekday: 1,
      time: '07:00',
      validFrom: '2026-09-01',
      validTo: null,
      excludeFromFirstTraining: true,
      training: { name: 'Ranný Mix', category: 'mix', firstTrainingAudience: ['adult'] },
    })
  })

  it('bez načítaného tréningu (depth 0) vráti null', () => {
    expect(toSlot({ ...doc, training: 3 })).toBeNull()
  })

  it('slotLabel = titulok v adminovi', () => {
    expect(slotLabel(1, '07:00', 'Ranný Mix')).toBe('Po 7:00 · Ranný Mix')
    expect(slotLabel(7, '09:00', 'Ranný Mix')).toBe('Ne 9:00 · Ranný Mix')
  })
})
