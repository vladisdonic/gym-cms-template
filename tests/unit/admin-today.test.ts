import { describe, expect, it } from 'vitest'

import { todaySchedule } from '@/components/admin/today'
import { type Slot, type SlotTraining, TRAINING_CATEGORY_COLORS } from '@/lib/schedule'

const training = (over: Partial<SlotTraining> = {}): SlotTraining => ({
  id: 1,
  name: 'Thailand Mix',
  slug: 'thailand-mix',
  category: 'mix',
  durationMinutes: 90,
  firstTrainingAudience: [],
  order: 1,
  ...over,
})

let nextId = 1
const slot = (weekday: Slot['weekday'], time: string, over: Partial<Slot> = {}): Slot => ({
  id: nextId++,
  weekday,
  time,
  training: training(),
  trainerName: null,
  validFrom: '2026-09-01',
  validTo: null,
  excludeFromFirstTraining: false,
  note: null,
  ...over,
})

// Sobota 14. 11. 2026 (ISO deň 6), 16:00 v Bratislave = 15:00 UTC
const now = new Date('2026-11-14T15:00:00Z')

describe('todaySchedule', () => {
  it('len dnešné termíny platného rozvrhu, zoradené; stav podľa času a dĺžky', () => {
    const slots = [
      slot(6, '17:00'),
      slot(6, '09:00', { training: training({ name: 'Kurz pre začiatočníkov', category: 'zac' }) }),
      slot(6, '15:30', { training: training({ name: 'Deti do 9 rokov', durationMinutes: 60 }) }),
      slot(5, '16:00'),
      slot(6, '12:00', { validTo: '2026-10-31' }),
      slot(6, '18:30', { validFrom: '2026-12-01' }),
    ]

    const out = todaySchedule(slots, now)

    expect(out).toMatchObject({ day: '2026-11-14', weekday: 6, closure: null })
    expect(out.rows.map((r) => [r.slot.time, r.state])).toEqual([
      ['09:00', 'past'],
      ['15:30', 'current'],
      ['17:00', undefined],
    ])
  })

  it('začiatok je už „current“, koniec už „past“', () => {
    const slots = [
      slot(6, '16:00', { training: training({ durationMinutes: 60 }) }),
      slot(6, '14:30'),
    ]
    const out = todaySchedule(slots, now)
    expect(out.rows.map((r) => [r.slot.time, r.state])).toEqual([
      ['14:30', 'past'],
      ['16:00', 'current'],
    ])
  })

  it('deň podľa Bratislavy, nie UTC', () => {
    // 23:30 UTC v piatok = 00:30 v sobotu
    const out = todaySchedule(
      [slot(5, '18:00'), slot(6, '09:00')],
      new Date('2026-11-13T23:30:00Z'),
    )
    expect(out.weekday).toBe(6)
    expect(out.rows.map((r) => r.slot.time)).toEqual(['09:00'])
  })

  it('deň bez tréningu zo „Sviatky a výpadky“', () => {
    const slots = [slot(6, '09:00')]
    expect(
      todaySchedule(slots, now, [{ date: '2026-11-14T00:00:00.000Z', note: ' Sviatok ' }]),
    ).toMatchObject({
      closure: { note: 'Sviatok' },
      rows: [],
    })
    expect(todaySchedule(slots, now, [{ date: '2026-11-14', note: null }]).closure).toEqual({
      note: null,
    })
    expect(todaySchedule(slots, now, [{ date: '2026-11-15' }]).rows).toHaveLength(1)
  })

  it('farby štítkov podľa boardu', () => {
    expect(TRAINING_CATEGORY_COLORS).toEqual({
      mix: 'green',
      zac: 'blue',
      deti: 'amber',
      zeny: 'pink',
      fight: 'purple',
    })
  })
})
