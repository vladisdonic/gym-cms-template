import { describe, expect, it } from 'vitest'

// Prázdny smoke test — overuje, že Vitest beží. Logiku testujú + (schedule, firstTraining, ics…).
describe('smoke', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2)
  })
})
