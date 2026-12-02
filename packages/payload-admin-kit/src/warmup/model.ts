/** Logika zahriatia databázy bez Reactu (unit testy). */
import type { AdminKitWarmupOptions } from './types'

export const DEFAULT_IDLE_MINUTES = 4

/** Čas nečinnosti v ms z options (`true` = predvolený, neplatné číslo = predvolený). */
export const idleMsOf = (options: AdminKitWarmupOptions | true): number => {
  const minutes = options === true ? undefined : options.idleMinutes
  const valid = typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0
  return (valid ? minutes : DEFAULT_IDLE_MINUTES) * 60_000
}

/** Zahriať? Prihlásený editor je späť a od poslednej požiadavky na server uplynulo `idleMs`. */
export const shouldWarm = ({
  loggedIn,
  now,
  lastServerAt,
  idleMs,
}: {
  loggedIn: boolean
  now: number
  lastServerAt: number
  idleMs: number
}): boolean => loggedIn && now - lastServerAt >= idleMs

/**
 * Lacný verejný dotaz do DB: `GET {api}/{auth kolekcia}/init` (Payload zistí, či existuje
 * používateľ — jeden `findOne`, bez prihlásenia, odpoveď len `{ initialized }`).
 */
export const warmupUrl = (apiRoute: string, userSlug: string): string =>
  `${apiRoute.replace(/\/+$/, '')}/${encodeURIComponent(userSlug)}/init`
