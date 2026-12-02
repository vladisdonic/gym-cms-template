import { describe, expect, it } from 'vitest'

import { weeklyTrainingsLabel } from '@/lib/home'
import type { Slot, Weekday } from '@/lib/schedule'

import { SLOTS } from '../../scripts/seed/content'

const slot = (i: number, validFrom = '2026-09-01', validTo: string | null = null): Slot => ({
  id: i + 1,
  weekday: ((i % 7) + 1) as Weekday,
  time: '17:00',
  training: {
    id: 1,
    name: 'Mix',
    slug: 'mix',
    category: 'mix',
    durationMinutes: 90,
    firstTrainingAudience: [],
    order: 0,
  },
  trainerName: null,
  validFrom,
  validTo,
  excludeFromFirstTraining: false,
  note: null,
})

const slots = (n: number) => Array.from({ length: n }, (_, i) => slot(i))

describe('weeklyTrainingsLabel (kapitola 01)', () => {
  it('rozvrh zo seedu = „28 tréningov týždenne“ ako v prototype', () => {
    expect(SLOTS).toHaveLength(28)
    expect(weeklyTrainingsLabel(slots(SLOTS.length), '2026-11-13')).toBe('28 tréningov týždenne')
  })

  it.each([
    [1, '1 tréning týždenne'],
    [2, '2 tréningy týždenne'],
    [4, '4 tréningy týždenne'],
    [5, '5 tréningov týždenne'],
    [21, '21 tréningov týždenne'],
  ])('skloňovanie: %i → %s', (n, label) => {
    expect(weeklyTrainingsLabel(slots(n), '2026-11-13')).toBe(label)
  })

  it('počíta len rozvrh platný v daný deň', () => {
    const list = [slot(0, '2026-09-01', '2026-10-31'), slot(1, '2026-09-01'), slot(2, '2026-12-01')]
    expect(weeklyTrainingsLabel(list, '2026-11-13')).toBe('1 tréning týždenne')
    expect(weeklyTrainingsLabel(list, '2026-12-01')).toBe('2 tréningy týždenne')
  })

  it('prázdny rozvrh → null (údaj sa nezobrazí)', () => {
    expect(weeklyTrainingsLabel([], '2026-11-13')).toBeNull()
    expect(weeklyTrainingsLabel([slot(0, '2027-01-01')], '2026-11-13')).toBeNull()
  })
})
