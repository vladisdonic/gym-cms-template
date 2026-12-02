import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const revalidatePath = vi.hoisted(() => vi.fn())
vi.mock('next/cache', () => ({ revalidatePath }))

import { GET } from '@/app/api/cron/revalidate/route'

/** Denná revalidácia webu (Vercel cron → /api/cron/revalidate, ). */
const call = (authorization?: string) =>
  GET(
    new Request('http://localhost/api/cron/revalidate', {
      headers: authorization ? { authorization } : {},
    }),
  )

describe('GET /api/cron/revalidate', () => {
  beforeEach(() => revalidatePath.mockClear())
  afterEach(() => vi.unstubAllEnvs())

  it('bez nastaveného CRON_SECRET odmietne každé volanie', () => {
    vi.stubEnv('CRON_SECRET', '')
    expect(call('Bearer ').status).toBe(401)
    expect(call().status).toBe(401)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('odmietne chýbajúci a nesprávny token', () => {
    vi.stubEnv('CRON_SECRET', 'tajne-123')
    expect(call().status).toBe(401)
    expect(call('Bearer zle-123').status).toBe(401)
    expect(call('tajne-123').status).toBe(401)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('so správnym tokenom pregeneruje celý web', async () => {
    vi.stubEnv('CRON_SECRET', 'tajne-123')
    const res = call('Bearer tajne-123')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ revalidated: true })
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout')
  })
})
