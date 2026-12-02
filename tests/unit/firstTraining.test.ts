import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  doneTitle,
  findOption,
  type FirstTrainingOption,
  formatShortDate,
  toFirstTrainingSlots,
  upcoming,
  zonedClock,
  zonedTime,
} from '@/lib/firstTraining'
import { closureDays, type Slot, type Weekday } from '@/lib/schedule'

import { SLOTS, TRAININGS } from '../../scripts/seed/content'

// termíny prvého tréningu s pevnými hodinami. 2026-11-12 je štvrtok.

const seedSlots = (
  validFrom: string,
  validTo: string | null,
  { idOffset = 0, retime = {} as Record<string, string> } = {},
): Slot[] =>
  SLOTS.map((s, i) => {
    const t = TRAININGS.find((tr) => tr.name === s.training)!
    return {
      id: i + 1 + idOffset,
      weekday: s.weekday as Weekday,
      time: retime[s.training] ?? s.time,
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

const slots = toFirstTrainingSlots(seedSlots('2026-09-01', null))

/** Bratislavský čas → okamih v UTC (testy píšu hodiny tak, ako ich vidí človek v meste). */
const at = (iso: string) => new Date(iso)

const view = (opts: FirstTrainingOption[]) =>
  opts.map((o) => `${o.dayName} ${o.date} ${o.time} ${o.name}`)

afterEach(() => {
  vi.useRealTimers()
})

describe('upcoming — pevné hodiny (vi.setSystemTime)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('štvrtok 16:00: dnes 18:30, zajtra, nedeľa a pondelok — 6 termínov', () => {
    vi.setSystemTime(at('2026-11-12T16:00:00+01:00'))
    const opts = upcoming(slots, 'adult')
    expect(view(opts)).toEqual([
      'Dnes 12. 11. 18:30 Ranný Mix',
      'Zajtra 13. 11. 17:00 Kurz pre začiatočníkov',
      'Zajtra 13. 11. 18:00 Thailand Mix',
      'Nedeľa 15. 11. 9:00 Ranný Mix',
      'Pondelok 16. 11. 17:00 Kurz pre začiatočníkov',
      'Pondelok 16. 11. 18:00 Thailand Mix',
    ])
    expect(opts.map((o) => o.dayOn)).toEqual([
      'dnes',
      'zajtra',
      'zajtra',
      'v nedeľu',
      'v pondelok',
      'v pondelok',
    ])
    expect(opts.map((o) => o.ticketDate)).toEqual([
      'Št 12. 11.',
      'Pi 13. 11.',
      'Pi 13. 11.',
      'Ne 15. 11.',
      'Po 16. 11.',
      'Po 16. 11.',
    ])
    expect(new Date(opts[0].start).toISOString()).toBe('2026-11-12T17:30:00.000Z')
    expect(new Set(opts.map((o) => o.key)).size).toBe(6)
  })

  it('piatok 16:30: 17:00 je o menej než hodinu a vypadne, 18:00 ostane (cutoff 60 min)', () => {
    vi.setSystemTime(at('2026-11-13T16:30:00+01:00'))
    expect(view(upcoming(slots, 'adult'))).toEqual([
      'Dnes 13. 11. 18:00 Thailand Mix',
      'Nedeľa 15. 11. 9:00 Ranný Mix',
      'Pondelok 16. 11. 17:00 Kurz pre začiatočníkov',
      'Pondelok 16. 11. 18:00 Thailand Mix',
      'Utorok 17. 11. 18:30 Ranný Mix',
      'Streda 18. 11. 17:00 Kurz pre začiatočníkov',
    ])
  })

  it('hranica cutoffu: presne 60 min ešte áno, 59 min už nie', () => {
    vi.setSystemTime(at('2026-11-13T16:00:00+01:00'))
    expect(upcoming(slots, 'adult')[0]).toMatchObject({ dayName: 'Dnes', time: '17:00' })
    vi.setSystemTime(at('2026-11-13T16:01:00+01:00'))
    expect(upcoming(slots, 'adult')[0]).toMatchObject({ dayName: 'Dnes', time: '18:00' })
  })

  it('sobota (deň bez tréningu): prvý termín je zajtra v nedeľu', () => {
    vi.setSystemTime(at('2026-11-14T10:00:00+01:00'))
    const opts = upcoming(slots, 'adult')
    expect(opts[0]).toMatchObject({
      dayName: 'Zajtra',
      date: '15. 11.',
      time: '9:00',
      name: 'Ranný Mix',
      dayOn: 'zajtra',
      ticketDate: 'Ne 15. 11.',
    })
    expect(opts).toHaveLength(6)
  })

  it('ženy, deti: len svoje tréningy a dni; okno d = 0 … 14 môže dať menej než 6', () => {
    vi.setSystemTime(at('2026-11-14T10:00:00+01:00'))
    expect(view(upcoming(slots, 'zena'))).toEqual([
      'Utorok 17. 11. 17:30 Ženský tréning',
      'Štvrtok 19. 11. 17:30 Ženský tréning',
      'Utorok 24. 11. 17:30 Ženský tréning',
      'Štvrtok 26. 11. 17:30 Ženský tréning',
    ])
    vi.setSystemTime(at('2026-11-12T10:00:00+01:00'))
    // štvrtok 12. → štvrtok 26. (d = 14) je posledný deň okna
    expect(view(upcoming(slots, 'kid9'))).toEqual([
      'Dnes 12. 11. 16:30 Deti do 9 rokov',
      'Utorok 17. 11. 16:30 Deti do 9 rokov',
      'Štvrtok 19. 11. 16:30 Deti do 9 rokov',
      'Utorok 24. 11. 16:30 Deti do 9 rokov',
      'Štvrtok 26. 11. 16:30 Deti do 9 rokov',
    ])
    expect(view(upcoming(slots, 'kid12')).slice(0, 2)).toEqual([
      'Pondelok 16. 11. 16:30 Deti 10 – 12 rokov',
      'Streda 18. 11. 16:30 Deti 10 – 12 rokov',
    ])
  })

  it('dospelým nikdy Sparing Box, Thai Fight ani 7:00 a 15:30 — celý týždeň po hodinách', () => {
    const names = new Set<string>()
    const times = new Set<string>()
    for (let h = 0; h < 7 * 24; h += 1) {
      vi.setSystemTime(new Date(Date.parse('2026-11-16T00:00:00+01:00') + h * 3_600_000))
      for (const o of upcoming(slots, 'adult')) {
        names.add(o.name)
        times.add(o.time)
      }
    }
    expect([...names].sort()).toEqual(['Kurz pre začiatočníkov', 'Ranný Mix', 'Thailand Mix'])
    expect(times.has('7:00')).toBe(false)
    expect(times.has('15:30')).toBe(false)
  })

  it('25. 10. 2026 (koniec letného času): dnes a zajtra podľa Bratislavy, časy v CET', () => {
    // 00:30 SELČ — v UTC je ešte 24. 10.
    vi.setSystemTime(at('2026-10-25T00:30:00+02:00'))
    let opts = upcoming(slots, 'adult')
    expect(opts[0]).toMatchObject({ dayName: 'Dnes', date: '25. 10.', time: '9:00' })
    expect(new Date(opts[0].start).toISOString()).toBe('2026-10-25T08:00:00.000Z')
    expect(opts[1]).toMatchObject({ dayName: 'Zajtra', date: '26. 10.', time: '17:00' })
    expect(new Date(opts[1].start).toISOString()).toBe('2026-10-26T16:00:00.000Z')

    // 8:30 SEČ (po zmene) → 9:00 je o 30 min a vypadne
    vi.setSystemTime(at('2026-10-25T08:30:00+01:00'))
    opts = upcoming(slots, 'adult')
    expect(opts[0]).toMatchObject({ dayName: 'Zajtra', date: '26. 10.', time: '17:00' })

    // piatok pred zmenou: 17:00 je ešte v lete (+2)
    vi.setSystemTime(at('2026-10-23T12:00:00+02:00'))
    opts = upcoming(slots, 'adult')
    expect(new Date(opts[0].start).toISOString()).toBe('2026-10-23T15:00:00.000Z')
  })

  it('jarná zmena času (28. 3. 2027): nedeľa 9:00 je v SELČ', () => {
    vi.setSystemTime(at('2027-03-27T19:30:00+01:00'))
    const opts = upcoming(slots, 'adult')
    expect(opts[0]).toMatchObject({ dayName: 'Zajtra', date: '28. 3.', time: '9:00' })
    expect(new Date(opts[0].start).toISOString()).toBe('2027-03-28T07:00:00.000Z')
  })

  it('koniec platnosti rozvrhu: po validTo sa ponúkne len nový rozvrh', () => {
    vi.setSystemTime(at('2026-11-12T16:00:00+01:00'))
    const old = toFirstTrainingSlots(seedSlots('2026-09-01', '2026-11-15'))
    expect(view(upcoming(old, 'adult'))).toEqual([
      'Dnes 12. 11. 18:30 Ranný Mix',
      'Zajtra 13. 11. 17:00 Kurz pre začiatočníkov',
      'Zajtra 13. 11. 18:00 Thailand Mix',
      'Nedeľa 15. 11. 9:00 Ranný Mix',
    ])
    const next = toFirstTrainingSlots(
      seedSlots('2026-11-16', null, {
        idOffset: 100,
        retime: { 'Kurz pre začiatočníkov': '17:30' },
      }),
    )
    const opts = upcoming([...old, ...next], 'adult')
    expect(view(opts).slice(3)).toEqual([
      'Nedeľa 15. 11. 9:00 Ranný Mix',
      'Pondelok 16. 11. 17:30 Kurz pre začiatočníkov',
      'Pondelok 16. 11. 18:00 Thailand Mix',
    ])
    expect(opts[4].slotId).toBeGreaterThan(100)
  })

  it('sviatky z closures sa preskočia — aj ISO dátum z Payloadu', () => {
    vi.setSystemTime(at('2026-11-12T16:00:00+01:00'))
    // polnoc 13. 11. v Bratislave = 12. 11. 23:00 UTC
    const closures = closureDays([{ date: '2026-11-12T23:00:00.000Z' }])
    expect([...closures]).toEqual(['2026-11-13'])
    const opts = upcoming(slots, 'adult', closures)
    expect(opts.some((o) => o.day === '2026-11-13')).toBe(false)
    expect(view(opts)).toEqual([
      'Dnes 12. 11. 18:30 Ranný Mix',
      'Nedeľa 15. 11. 9:00 Ranný Mix',
      'Pondelok 16. 11. 17:00 Kurz pre začiatočníkov',
      'Pondelok 16. 11. 18:00 Thailand Mix',
      'Utorok 17. 11. 18:30 Ranný Mix',
      'Streda 18. 11. 17:00 Kurz pre začiatočníkov',
    ])
    expect(upcoming(slots, 'adult', ['2026-11-12'])[0].dayName).toBe('Zajtra')
  })

  it('výsledok nezávisí od časovej zóny procesu (prehliadač v New Yorku či Tokiu)', () => {
    const before = process.env.TZ
    try {
      vi.setSystemTime(at('2026-11-12T23:30:00+01:00')) // v New Yorku je ešte 17:30
      const expected = view(upcoming(slots, 'adult'))
      expect(expected[0]).toBe('Zajtra 13. 11. 17:00 Kurz pre začiatočníkov')
      for (const tz of ['America/New_York', 'Asia/Tokyo', 'UTC']) {
        process.env.TZ = tz
        expect(view(upcoming(slots, 'adult'))).toEqual(expected)
      }
    } finally {
      process.env.TZ = before
    }
  })
})

describe('pomocné funkcie', () => {
  it('zonedTime / zonedClock v Bratislave', () => {
    expect(new Date(zonedTime('2026-11-14', '17:00')).toISOString()).toBe(
      '2026-11-14T16:00:00.000Z',
    )
    expect(new Date(zonedTime('2026-07-01', '09:00')).toISOString()).toBe(
      '2026-07-01T07:00:00.000Z',
    )
    expect(zonedClock(Date.parse('2026-10-25T01:30:00Z'))).toEqual({
      day: '2026-10-25',
      time: '02:30:00',
    })
    expect(zonedClock(Date.parse('2026-12-31T23:30:00Z'))).toEqual({
      day: '2027-01-01',
      time: '00:30:00',
    })
  })

  it('formatShortDate a doneTitle', () => {
    expect(formatShortDate('2026-11-04')).toBe('4. 11.')
    expect(formatShortDate('2027-01-01')).toBe('1. 1.')
    expect(doneTitle('Vidíme sa {den}.', { dayOn: 'vo štvrtok' })).toBe('Vidíme sa vo štvrtok.')
  })

  it('toFirstTrainingSlots vynechá vylúčené sloty a tréningy bez audience', () => {
    const all = seedSlots('2026-09-01', null)
    const ft = toFirstTrainingSlots(all)
    expect(ft.length).toBe(
      all.filter((s) => !s.excludeFromFirstTraining && s.training.firstTrainingAudience.length)
        .length,
    )
    expect(ft.some((s) => ['Thai Fight', 'Sparing Box'].includes(s.training.name))).toBe(false)
    expect(ft.some((s) => s.time === '07:00' || s.time === '15:30')).toBe(false)
    expect(Object.keys(ft[0].training).sort()).toEqual([
      'durationMinutes',
      'firstTrainingAudience',
      'name',
      'order',
    ])
  })

  it('findOption overí slot proti rozvrhu', () => {
    const now = at('2026-11-12T16:00:00+01:00')
    const zac = slots.find((s) => s.training.name === 'Kurz pre začiatočníkov' && s.weekday === 5)!
    expect(findOption(slots, zac.id, '2026-11-13', [], now)).toMatchObject({
      name: 'Kurz pre začiatočníkov',
      time: '17:00',
      dayName: 'Zajtra',
    })
    // zlý deň v týždni, sviatok, mimo okna, neznámy slot
    expect(findOption(slots, zac.id, '2026-11-14', [], now)).toBeNull()
    expect(findOption(slots, zac.id, '2026-11-13', ['2026-11-13'], now)).toBeNull()
    expect(findOption(slots, zac.id, '2026-12-04', [], now)).toBeNull()
    expect(findOption(slots, zac.id, '2026-11-06', [], now)).toBeNull()
    expect(findOption(slots, 9999, '2026-11-13', [], now)).toBeNull()
    // vylúčený slot (7:00) sa nedá stiahnuť
    const all = seedSlots('2026-09-01', null)
    const early = all.find((s) => s.time === '07:00' && s.weekday === 5 - 1)!
    expect(findOption(all, early.id, '2026-11-12', [], now)).toBeNull()
    // pred platnosťou rozvrhu
    expect(findOption(slots, zac.id, '2026-08-28', [], at('2026-08-27T12:00:00+02:00'))).toBeNull()
  })
})
