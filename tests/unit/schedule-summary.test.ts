import { describe, expect, it } from 'vitest'

import {
  addDays,
  closuresInWeek,
  formatDays,
  getActiveSlots,
  type Slot,
  summary,
  summaryText,
  type Weekday,
  weekDays,
} from '@/lib/schedule'

import { SLOTS, TRAININGS } from '../../scripts/seed/content'

const slots: Slot[] = SLOTS.map((s, i) => {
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
    validFrom: '2026-09-01',
    validTo: null,
    excludeFromFirstTraining: Boolean(s.exclude),
    note: null,
  }
})
const active = getActiveSlots(slots, '2026-11-13')
const idOf = (name: string) => TRAININGS.findIndex((t) => t.name === name) + 1

/** Očakávaný súhrn termínov každej skupiny v ukážkovom rozvrhu (názov → dni a čas). */
const expectedGroups: { name: string; when: string; time: string | null }[] = [
  { name: 'Kurz pre začiatočníkov', when: 'Po · St · Pi', time: '17:00' },
  { name: 'Thailand Mix', when: 'Po – Št 15:30 · Po · St · Pi 18:00', time: null },
  { name: 'Ranný Mix', when: 'Po – Št 7:00 · Ut · Št 18:30 · Ne 9:00', time: null },
  { name: 'Thai Fight', when: 'Po · St · Pi', time: '17:00' },
  { name: 'Sparing Box', when: 'Ut · Št', time: '17:00' },
  { name: 'Ženský tréning', when: 'Ut · Št', time: '17:30' },
  { name: 'Deti do 9 rokov', when: 'Ut · Št', time: '16:30' },
  { name: 'Deti 10 – 12 rokov', when: 'Po · St', time: '16:30' },
]

describe('summary() — súhrn termínov skupín v ukážkovom rozvrhu', () => {
  it('ukážkový rozvrh má 8 skupín v poradí seedu', () => {
    expect(expectedGroups.map((g) => g.name)).toEqual(TRAININGS.map((t) => t.name))
  })

  it.each(expectedGroups)('$name → „$when“ $time', ({ name, when, time }) => {
    expect(summary({ id: idOf(name) }, active)).toEqual({ when, time })
  })

  it('Ranný Mix (viac časov, rozsah, nedeľa)', () => {
    expect(summary({ id: idOf('Ranný Mix') }, active)).toEqual({
      when: 'Po – Št 7:00 · Ut · Št 18:30 · Ne 9:00',
      time: null,
    })
  })

  it('jediný čas: dni do .m, čas do .slot-t', () => {
    expect(summary({ id: idOf('Kurz pre začiatočníkov') }, active)).toEqual({
      when: 'Po · St · Pi',
      time: '17:00',
    })
  })

  it('whenOverride má prednosť (aj bez slotov)', () => {
    expect(summary({ id: 999, whenOverride: ' Podľa dohody ' }, active)).toEqual({
      when: 'Podľa dohody',
      time: null,
    })
    expect(summary({ id: idOf('Thai Fight'), whenOverride: '' }, active)?.time).toBe('17:00')
  })

  it('bez slotov → null', () => {
    expect(summary({ id: 999 }, active)).toBeNull()
    expect(summary({ id: idOf('Ranný Mix') }, [])).toBeNull()
  })

  it('summaryText spojí dni a čas', () => {
    expect(summaryText(summary({ id: idOf('Sparing Box') }, active))).toBe('Ut · Št 17:00')
    expect(summaryText(summary({ id: idOf('Thailand Mix') }, active))).toBe(
      'Po – Št 15:30 · Po · St · Pi 18:00',
    )
    expect(summaryText(null)).toBeNull()
  })
})

describe('formatDays', () => {
  it.each<[Weekday[], string]>([
    [[1, 2, 3, 4], 'Po – Št'],
    [[1, 2, 3], 'Po – St'],
    [[1, 2], 'Po · Ut'],
    [[1, 3, 5], 'Po · St · Pi'],
    [[5, 1, 3, 3], 'Po · St · Pi'],
    [[1, 2, 3, 5], 'Po – St · Pi'],
    [[1, 2, 3, 4, 5, 6, 7], 'Po – Ne'],
    [[7], 'Ne'],
  ])('%j → %s', (days, expected) => {
    expect(formatDays(days)).toBe(expected)
  })
})

describe('týždeň a sviatky', () => {
  it('weekDays: pondelok až nedeľa v Bratislave', () => {
    expect(weekDays('2026-11-13')).toEqual([
      '2026-11-09',
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
      '2026-11-13',
      '2026-11-14',
      '2026-11-15',
    ])
    // nedeľa 23:30 UTC = pondelok 00:30 v Bratislave → nový týždeň
    expect(weekDays(new Date('2026-11-15T23:30:00Z'))[0]).toBe('2026-11-16')
    // týždeň so zmenou času
    expect(weekDays('2026-10-25')).toEqual([
      '2026-10-19',
      '2026-10-20',
      '2026-10-21',
      '2026-10-22',
      '2026-10-23',
      '2026-10-24',
      '2026-10-25',
    ])
  })

  it('addDays cez koniec mesiaca a roka', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('closuresInWeek vráti len dni aktuálneho týždňa', () => {
    const closures = [
      { date: '2026-11-16T23:00:00.000Z', note: 'Štátny sviatok — bez tréningu' }, // ut 17. 11.
      { date: '2026-11-17', note: 'Druhá poznámka' },
      { date: '2026-11-22', note: null }, // ne
      { date: '2026-11-24', note: 'Ďalší týždeň' },
      { date: '2026-11-15', note: 'Minulý týždeň' },
    ]
    expect(closuresInWeek(closures, '2026-11-18')).toEqual({
      2: ['Štátny sviatok — bez tréningu', 'Druhá poznámka'],
      7: [''],
    })
    expect(closuresInWeek(null, '2026-11-18')).toEqual({})
  })
})
