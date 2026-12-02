import type { PayloadRequest } from 'payload'
import { describe, expect, it } from 'vitest'

import { keyAllows, rememberKey } from './access'

const reqWith = async (settings: Record<string, unknown>) => {
  const req = { context: {} } as unknown as PayloadRequest
  await rememberKey(req, () => Promise.resolve(settings as never))
  return req
}

describe('oprávnenia kľúča pre vlastné nástroje', () => {
  it('checkboxy kolekcie/globalu podľa camelCase slugu', async () => {
    const req = await reqWith({
      pricing: { find: true, update: false },
      trainingsPage: { find: true, update: true },
    })
    expect(keyAllows(req, 'pricing', 'find')).toBe(true)
    expect(keyAllows(req, 'pricing', 'update')).toBe(false)
    expect(keyAllows(req, 'trainings-page', 'update')).toBe(true)
    expect(keyAllows(req, 'posts', 'find')).toBe(false)
  })

  it('bez kľúča v kontexte nič', () => {
    expect(keyAllows({ context: {} } as unknown as PayloadRequest, 'pricing', 'find')).toBe(false)
  })
})
