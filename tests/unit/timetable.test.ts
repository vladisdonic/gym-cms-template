import { afterEach, describe, expect, it, vi } from 'vitest'

import { TRAINING_CATEGORIES } from '@/collections/Trainings'
import { CATEGORY_LABELS } from '@/lib/copy'
import type { Slot, Weekday } from '@/lib/schedule'
import { buildTimetable, DOW_SCRIPT, todayWeekday } from '@/lib/timetable'

import { SLOTS, TRAININGS } from '../../scripts/seed/content'

const seedSlots = (validFrom: string, validTo: string | null, idOffset = 0): Slot[] =>
  SLOTS.map((s, i) => {
    const t = TRAININGS.find((tr) => tr.name === s.training)!
    return {
      id: i + 1 + idOffset,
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
const slots = seedSlots('2026-09-01', null)

describe('buildTimetable', () => {
  it('celý týždeň: hlavičky dní, počty a texty kategórií', () => {
    const m = buildTimetable(slots, [], 'all', '2026-11-13')
    expect(m.shown).toBe('28 tréningov týždenne')
    expect(m.days.map((d) => `${d.full} ${d.count}`)).toEqual([
      'Pondelok 6×',
      'Utorok 6×',
      'Streda 6×',
      'Štvrtok 6×',
      'Piatok 3×',
      'Sobota —',
      'Nedeľa 1×',
    ])
    expect(m.days[0].slots[0]).toMatchObject({
      time: '7:00',
      name: 'Ranný Mix',
      catLabel: 'Všetky úrovne',
      state: null,
    })
    expect(m.days[4].slots.map((s) => s.name)).toEqual([
      'Kurz pre začiatočníkov',
      'Thai Fight',
      'Thailand Mix',
    ])
  })

  it.each([
    ['zac', 3],
    ['deti', 4],
    ['zeny', 2],
    ['fight', 5],
  ] as const)('filter %s → „%i z 28 tréningov“, ostatné is-dim', (filter, hits) => {
    const m = buildTimetable(slots, [], filter, '2026-11-13')
    expect(m.shown).toBe(`${hits} z 28 tréningov`)
    const all = m.days.flatMap((d) => d.slots)
    expect(all.filter((s) => s.state === 'hit')).toHaveLength(hits)
    expect(all.filter((s) => s.state === 'dim')).toHaveLength(28 - hits)
  })

  it('rozvrh platný v daný deň (zmena rozvrhu sa prejaví bez zásahu)', () => {
    const next = seedSlots('2027-01-01', null, 100).filter((s) => s.weekday !== 7)
    const old = seedSlots('2026-09-01', '2026-12-31')
    expect(buildTimetable([...old, ...next], [], 'all', '2026-12-31').total).toBe(28)
    const jan = buildTimetable([...old, ...next], [], 'all', '2027-01-01')
    expect(jan.total).toBe(27)
    expect(jan.days[6].count).toBe('—')
  })

  it('sviatky v aktuálnom týždni s náhradným textom', () => {
    const m = buildTimetable(
      slots,
      [
        { date: '2026-11-17', note: 'Štátny sviatok' },
        { date: '2026-11-15', note: '' },
      ],
      'all',
      '2026-11-18',
    )
    expect(m.days[1].notes).toEqual(['Štátny sviatok'])
    expect(m.days[6].notes).toEqual([])
    expect(
      buildTimetable(slots, [{ date: '2026-11-15' }], 'all', '2026-11-13').days[6].notes,
    ).toEqual(['Sviatok — bez tréningu'])
  })

  it('skloňovanie počtov', () => {
    const one = slots.filter((s) => s.weekday === 7)
    expect(buildTimetable(one, [], 'all', '2026-11-13').shown).toBe('1 tréning týždenne')
    expect(buildTimetable(one, [], 'deti', '2026-11-13').shown).toBe('0 z 1 tréningu')
    expect(buildTimetable(slots.slice(0, 3), [], 'all', '2026-11-13').shown).toBe(
      '3 tréningy týždenne',
    )
  })

  it('texty kategórií v copy.ts sedia s kolekciou Tréningy', () => {
    expect(Object.entries(CATEGORY_LABELS)).toEqual(
      TRAINING_CATEGORIES.map((c) => [c.value, c.label]),
    )
  })
})

describe('dnešný deň (7.1)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('todayWeekday počíta v Bratislave', () => {
    expect(todayWeekday(new Date('2026-11-15T23:30:00Z'))).toBe(1)
    expect(todayWeekday(new Date('2026-11-15T22:30:00Z'))).toBe(7)
  })

  it.each([
    ['2026-11-13T09:00:00Z', '5'],
    ['2026-11-15T23:30:00Z', '1'], // nedeľa v UTC, pondelok v Bratislave
    ['2026-10-25T01:30:00Z', '7'], // noc zmeny času
  ])('DOW_SCRIPT pri %s nastaví data-dow=%s', (iso, dow) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(iso))
    const attrs: Record<string, string> = {}
    const document = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } }
    new Function('document', DOW_SCRIPT)(document)
    expect(attrs['data-dow']).toBe(dow)
  })
})
