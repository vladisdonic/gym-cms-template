import type { Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { DEFAULT_IDLE_MINUTES, idleMsOf, shouldWarm, warmupUrl } from './model'

const brand = { name: 'Testovací web' }
const providers = (config: Config | Promise<Config>) =>
  ((config as Config).admin?.components?.providers ?? []) as unknown[]

describe('zahriatie DB — model', () => {
  it('čas nečinnosti: predvolený, vlastný, neplatný = predvolený', () => {
    expect(idleMsOf(true)).toBe(DEFAULT_IDLE_MINUTES * 60_000)
    expect(idleMsOf({})).toBe(4 * 60_000)
    expect(idleMsOf({ idleMinutes: 2 })).toBe(2 * 60_000)
    expect(idleMsOf({ idleMinutes: 0 })).toBe(4 * 60_000)
    expect(idleMsOf({ idleMinutes: Number.NaN })).toBe(4 * 60_000)
  })

  it('zahreje len prihláseného po aspoň idleMs od poslednej požiadavky', () => {
    const base = { loggedIn: true, lastServerAt: 1_000, idleMs: 240_000 }
    expect(shouldWarm({ ...base, now: 1_000 + 239_999 })).toBe(false)
    expect(shouldWarm({ ...base, now: 1_000 + 240_000 })).toBe(true)
    expect(shouldWarm({ ...base, loggedIn: false, now: 1_000 + 600_000 })).toBe(false)
  })

  it('URL: init endpoint auth kolekcie, bez dvojitého lomítka', () => {
    expect(warmupUrl('/api', 'users')).toBe('/api/users/init')
    expect(warmupUrl('/api/', 'users')).toBe('/api/users/init')
  })
})

describe('zahriatie DB — plugin', () => {
  it('predvolene vypnuté: config bez providera', () => {
    const out = adminKit({ brand, login: false })({ secret: 'x' } as Config)
    expect(JSON.stringify(providers(out))).not.toContain('DbWarmup')
  })

  it('warmup: true pridá provider za providery projektu', () => {
    const own = '/components/Own#Own'
    const out = adminKit({ brand, login: false, warmup: { idleMinutes: 3 } })({
      secret: 'x',
      admin: { components: { providers: [own] } },
    } as Config)
    const list = providers(out)
    expect(list[0]).toBe(own)
    expect(list.at(-1)).toEqual({
      path: '@gym-cms/admin-kit/rsc#DbWarmup',
      clientProps: { kit: { idleMs: 180_000 } },
    })
  })
})
