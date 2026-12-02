import { type APIRequestContext, expect, test } from '@playwright/test'

import { addDays, zonedDay } from '@/lib/schedule'

import { authHeaders, skipWithoutAdmin } from './admin'

// Nový rozvrh od dátumu a jeho zrušenie cez endpointy. Mení DB, ale zrušenie
// ju vráti do pôvodného stavu → len desktop, bez E2E_ADMIN_* sa preskočí (v CI nebeží).

type Doc = { id: number; validFrom: string; validTo?: string | null; trainer?: number | null }

const snapshot = async (request: APIRequestContext, headers: Record<string, string>) => {
  const res = await request.get('/api/schedule-slots?depth=0&limit=500&sort=id', { headers })
  expect(res.ok()).toBe(true)
  const { docs } = (await res.json()) as { docs: Doc[] }
  return docs.map((d) => ({ id: d.id, validFrom: d.validFrom, validTo: d.validTo ?? null }))
}

test('nový rozvrh od dátumu: kópia, odmietnutie druhého, zrušenie vráti pôvodný stav', async ({
  request,
}) => {
  skipWithoutAdmin()
  const headers = await authHeaders(request)
  const start = addDays(zonedDay(new Date()), 60)
  const end = addDays(start, -1)
  const post = (path: string, data: unknown, h: Record<string, string> = headers) =>
    request.post(`/api/schedule-slots/${path}`, { data, headers: h })

  expect((await post('new-schedule', { start }, {})).status()).toBe(401)
  expect((await post('new-schedule', { start: '2027-02-30' })).status()).toBe(400)

  const before = await snapshot(request, headers)
  test.skip(
    before.some((d) => zonedDay(d.validFrom) > zonedDay(new Date())),
    'v DB už je pripravovaný rozvrh',
  )

  const created = await post('new-schedule', { start })
  expect(created.status()).toBe(200)
  const { copied } = (await created.json()) as { copied: number }
  expect(copied).toBeGreaterThan(0)

  try {
    const mid = await snapshot(request, headers)
    expect(mid).toHaveLength(before.length + copied)
    const copies = mid.filter((d) => zonedDay(d.validFrom) === start)
    expect(copies).toHaveLength(copied)
    expect(mid.filter((d) => d.validTo && zonedDay(d.validTo) === end)).toHaveLength(copied)

    expect((await post('new-schedule', { start: addDays(start, 7) })).status()).toBe(409)
  } finally {
    const cancelled = await post('cancel-schedule', { start })
    expect(cancelled.status()).toBe(200)
  }
  expect(await snapshot(request, headers)).toEqual(before)
})
