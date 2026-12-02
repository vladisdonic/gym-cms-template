import { describe, expect, it } from 'vitest'

import { slotsEndingSoon, slotsWithoutTrainer } from '@/components/admin/waiting'

// Štvrtok 19. 11. 2026, 00:30 v Bratislave = 18. 11. 23:30 UTC → deň je 19. 11.
const now = new Date('2026-11-18T23:30:00Z')

describe('filtre „Čaká na teba“', () => {
  it('bez trénera: deň podľa Bratislavy, platné termíny', () => {
    expect(slotsWithoutTrainer(now)).toEqual({
      and: [
        { trainer: { exists: false } },
        {
          or: [
            { validTo: { exists: false } },
            { validTo: { greater_than_equal: '2026-11-19T00:00:00.000Z' } },
          ],
        },
      ],
    })
  })

  it('rozvrh končí do 14 dní: od dnes po dnes + 14 vrátane', () => {
    expect(slotsEndingSoon(now)).toEqual({
      and: [
        { validTo: { greater_than_equal: '2026-11-19T00:00:00.000Z' } },
        { validTo: { less_than_equal: '2026-12-03T23:59:59.999Z' } },
      ],
    })
  })

  it('hranica mesiaca a roka', () => {
    const out = slotsEndingSoon(new Date('2026-12-25T10:00:00Z')) as { and: unknown[] }
    expect(out.and[1]).toEqual({ validTo: { less_than_equal: '2027-01-08T23:59:59.999Z' } })
  })
})
