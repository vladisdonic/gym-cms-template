/** Čistá logika prihlásenia (bez Reactu), testovaná v `login.test.ts`. */
import { pluralSk } from '../shared/text'
import type { AdminKitLabels } from '../types'

/** Props pruhu chyby prihlásenia (texty z `labels` kitu). */
export type LoginErrorKitProps = {
  /** „Chyba prihlásenia“ — tučne pred hláškou Payloadu. */
  title: string
  /** Veta o zamknutí účtu; `{attempts}` a `{minutes}` doplní `lockHint`. */
  hint: string
  /** Tvary „minútu“ / „minúty“ / „minút“ pre `{minutes}`. */
  minutes: [one: string, few: string, many: string]
}

export const loginErrorProps = (labels: AdminKitLabels): LoginErrorKitProps => ({
  title: labels.loginError,
  hint: labels.loginLockHint,
  minutes: [labels.loginMinuteOne, labels.loginMinuteFew, labels.loginMinuteMany],
})

/**
 * Veta o zamknutí účtu („Po 5 pokusoch sa účet na 10 minút zamkne.“). Bez zamykania
 * (`maxLoginAttempts` 0 alebo chýba) prázdna.
 */
export const lockHint = (
  { hint, minutes: [one, few, many] }: Pick<LoginErrorKitProps, 'hint' | 'minutes'>,
  attempts: number | undefined,
  lockTime: number | undefined,
): string => {
  if (!attempts || attempts <= 0 || !lockTime) return ''
  const minutes = Math.max(1, Math.round(lockTime / 60_000))
  return hint
    .replace('{attempts}', String(attempts))
    .replace('{minutes}', `${minutes} ${pluralSk(minutes, one, few, many)}`)
}
