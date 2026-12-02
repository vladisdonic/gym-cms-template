import { describe, expect, it } from 'vitest'

import {
  formatDay,
  newSlotData,
  isFiltered,
  readView,
  saveView,
  shownView,
  scheduleWeek,
  schedulePeriods,
} from '@/components/admin/schedule/model'
import { isDay, type Slot, type Weekday, zonedDay } from '@/lib/schedule'
import { dayToISO, planCancel, planNewSchedule } from '@/lib/schedulePlan'

let nextId = 1
const slot = (
  weekday: Weekday,
  time: string,
  validFrom: string,
  validTo: string | null = null,
): Slot => ({
  id: nextId++,
  weekday,
  time,
  training: {
    id: 1,
    name: `Tréning ${time}`,
    slug: 'trening',
    category: 'mix',
    durationMinutes: 60,
    firstTrainingAudience: [],
    order: 0,
  },
  trainerName: null,
  validFrom,
  validTo,
  excludeFromFirstTraining: false,
  note: null,
})

describe('schedulePeriods', () => {
  it('bez budúcich termínov je len „Platný teraz“', () => {
    const slots = [slot(1, '07:00', '2026-09-01'), slot(2, '17:00', '2026-11-18')]
    expect(schedulePeriods(slots, '2026-11-18')).toEqual([
      { day: '2026-11-18', upcoming: false, until: null },
    ])
  })

  it('každý budúci začiatok platnosti je pripravovaný rozvrh, zoradené', () => {
    const slots = [
      slot(1, '07:00', '2026-09-01', '2027-01-31'),
      slot(1, '07:00', '2027-02-01', '2027-06-30'),
      slot(1, '08:00', '2027-02-01'),
      slot(1, '07:00', '2027-07-01'),
    ]
    expect(schedulePeriods(slots, '2026-11-18')).toEqual([
      { day: '2026-11-18', upcoming: false, until: '2027-01-31' },
      { day: '2027-02-01', upcoming: true, until: '2027-06-30' },
      { day: '2027-07-01', upcoming: true, until: null },
    ])
  })

  it('termín, ktorý začína dnes, nie je pripravovaný', () => {
    expect(schedulePeriods([slot(1, '07:00', '2026-11-18')], '2026-11-18')).toHaveLength(1)
  })
})

describe('scheduleWeek', () => {
  it('7 dní, len termíny platné v daný deň, zoradené podľa času', () => {
    const slots = [
      slot(1, '17:00', '2026-09-01'),
      slot(1, '07:00', '2026-09-01'),
      slot(3, '18:00', '2026-09-01', '2026-11-17'), // už skončil
      slot(5, '18:00', '2026-12-01'), // ešte nezačal
      slot(7, '10:00', '2026-09-01', '2026-11-18'), // končí dnes → platí
    ]
    const week = scheduleWeek(slots, '2026-11-18')
    expect(week.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(week[0].slots.map((s) => s.time)).toEqual(['07:00', '17:00'])
    expect(week[2].slots).toEqual([])
    expect(week[4].slots).toEqual([])
    expect(week[6].slots.map((s) => s.time)).toEqual(['10:00'])
  })
})

describe('newSlotData', () => {
  it('dátumy ako polnoc v Bratislave (leto aj zima)', () => {
    expect(dayToISO('2026-09-01')).toBe('2026-08-31T22:00:00.000Z')
    expect(dayToISO('2027-02-01')).toBe('2027-01-31T23:00:00.000Z')
    expect(zonedDay(dayToISO('2027-02-01'))).toBe('2027-02-01')
  })

  it('platí od začiatku obdobia, pred pripravovaným rozvrhom končí', () => {
    expect(newSlotData({ day: '2026-11-18', upcoming: false, until: '2027-01-31' }, 3)).toEqual({
      weekday: '3',
      validFrom: dayToISO('2026-11-18'),
      validTo: dayToISO('2027-01-31'),
    })
    expect(newSlotData({ day: '2027-02-01', upcoming: true, until: null }, 7)).toEqual({
      weekday: '7',
      validFrom: dayToISO('2027-02-01'),
    })
  })
})

describe('formatDay', () => {
  it('„1. 2. 2027“', () => {
    expect(formatDay('2027-02-01')).toBe('1. 2. 2027')
  })
})

describe('uložené zobrazenie', () => {
  const memory = () => {
    const data = new Map<string, string>()
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    }
  }

  it('predvolene Týždeň, uloží Tabuľku, neznáme hodnoty ignoruje', () => {
    const storage = memory()
    expect(readView(storage)).toBe('week')
    saveView(storage, 'table')
    expect(readView(storage)).toBe('table')
    storage.setItem('gg-schedule-view', 'gallery')
    expect(readView(storage)).toBe('week')
    expect(readView(null)).toBe('week')
  })

  it('odkaz s filtrom ukáže Tabuľku, kým používateľ neprepne', () => {
    expect(isFiltered(new URLSearchParams('where%5Btraining%5D%5Bequals%5D=3&limit=10'))).toBe(true)
    expect(isFiltered(new URLSearchParams('limit=10&sort=time'))).toBe(false)
    expect(isFiltered(null)).toBe(false)
    expect(shownView('week', true, null)).toBe('table')
    expect(shownView('week', true, 'week')).toBe('week')
    expect(shownView('week', false, 'table')).toBe('week')
    expect(shownView('table', false, null)).toBe('table')
  })

  it('zablokované úložisko nehodí výnimku', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(readView(broken)).toBe('week')
    expect(() => saveView(broken, 'table')).not.toThrow()
  })
})

describe('isDay a dayToISO', () => {
  it('len skutočný deň „YYYY-MM-DD“', () => {
    expect(isDay('2027-02-01')).toBe(true)
    expect(isDay('2027-02-30')).toBe(false)
    expect(isDay('2027-13-01')).toBe(false)
    expect(isDay('2027-01-32')).toBe(false)
    expect(isDay('2027-2-1')).toBe(false)
    expect(isDay(20270201)).toBe(false)
  })

  it('polnoc v deň zmeny času (marec, október) ostáva tým dňom', () => {
    expect(dayToISO('2027-03-28')).toBe('2027-03-27T23:00:00.000Z')
    expect(dayToISO('2026-10-25')).toBe('2026-10-24T22:00:00.000Z')
    expect(zonedDay(dayToISO('2027-03-28'))).toBe('2027-03-28')
    expect(zonedDay(dayToISO('2026-10-25'))).toBe('2026-10-25')
  })
})

describe('planNewSchedule', () => {
  const today = '2026-11-18'

  it('kopíruje termíny platné v deň D − 1 aj D, koniec starých = D − 1', () => {
    const keep = slot(1, '07:00', '2026-09-01')
    const longer = slot(2, '07:00', '2026-09-01', '2027-06-30')
    const endsBefore = slot(3, '07:00', '2026-09-01', '2027-01-31') // končí D − 1 sám
    const ended = slot(4, '07:00', '2026-09-01', '2026-10-31')
    const result = planNewSchedule([keep, longer, endsBefore, ended], '2027-02-01', today)
    expect(result).toEqual({
      ok: true,
      plan: { end: '2027-01-31', source: [keep, longer] },
    })
  })

  it('deň zmeny času: koniec starého rozvrhu je deň pred ním', () => {
    const result = planNewSchedule([slot(1, '07:00', '2026-09-01')], '2027-03-28', today)
    expect(result.ok && result.plan.end).toBe('2027-03-27')
  })

  it('odmietne dnešok a minulosť, existujúci pripravovaný rozvrh a prázdny rozvrh', () => {
    const slots = [slot(1, '07:00', '2026-09-01')]
    expect(planNewSchedule(slots, today, today)).toEqual({ ok: false, error: 'not-future' })
    expect(planNewSchedule(slots, '2026-11-01', today)).toEqual({ ok: false, error: 'not-future' })
    expect(
      planNewSchedule([...slots, slot(2, '08:00', '2026-12-01')], '2027-02-01', today),
    ).toEqual({ ok: false, error: 'upcoming-exists' })
    expect(planNewSchedule([], '2027-02-01', today)).toEqual({ ok: false, error: 'nothing' })
  })
})

describe('planCancel', () => {
  const today = '2026-11-18'

  it('zmaže termíny od D (aj ručne pridané), skopírovaným vráti koniec z kópie', () => {
    const old = slot(1, '07:00', '2026-09-01', '2027-01-31')
    const oldLonger = slot(2, '07:00', '2026-09-01', '2027-01-31')
    const endedItself = slot(3, '09:00', '2026-09-01', '2027-01-31') // končil D − 1 sám, bez kópie
    const other = slot(4, '07:00', '2026-09-01', '2026-12-31')
    const copy = slot(1, '07:00', '2027-02-01')
    const copyLonger = slot(2, '07:00', '2027-02-01', '2027-06-30')
    const manual = slot(5, '18:00', '2027-02-01')
    const result = planCancel(
      [old, oldLonger, endedItself, other, copy, copyLonger, manual],
      '2027-02-01',
      today,
    )
    expect(result).toEqual({
      ok: true,
      plan: {
        end: '2027-01-31',
        remove: [copy, copyLonger, manual],
        reopen: [
          { slot: old, validTo: null },
          { slot: oldLonger, validTo: '2027-06-30' },
        ],
      },
    })
  })

  it('odmietne rozvrh, ktorý už platí, prázdny a nie posledný pripravovaný', () => {
    const slots = [slot(1, '07:00', '2026-09-01'), slot(1, '07:00', '2027-02-01')]
    expect(planCancel(slots, today, today)).toEqual({ ok: false, error: 'not-future' })
    expect(planCancel(slots, '2027-03-01', today)).toEqual({ ok: false, error: 'nothing' })
    expect(planCancel([...slots, slot(2, '08:00', '2027-07-01')], '2027-02-01', today)).toEqual({
      ok: false,
      error: 'later-exists',
    })
  })
})
