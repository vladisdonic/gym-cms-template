/** Logika úprav v bunke bez Reactu a Payloadu (unit testy): oprávnenia, dátumy, stav. */
import type { DocStatus } from '../types'

type Permission = boolean | { permission?: boolean } | undefined

const granted = (value: Permission): boolean =>
  value === true || (typeof value === 'object' && value?.permission === true)

/** Oprávnenia kolekcie z `useAuth().permissions` (Payload ich skracuje na `true`). */
export type CollectionPermissions =
  | true
  | {
      update?: Permission
      fields?: true | Record<string, true | { read?: Permission; update?: Permission } | undefined>
    }
  | undefined

/**
 * Smie používateľ zmeniť pole v zozname? Payload v oprávneniach zamietnuté hodnoty maže
 * (`sanitizePermissions`): `fields: true` = všetky polia, pole `true` = všetky operácie,
 * inak musí mať pole `update`. Chýbajúce pole alebo `update` = zamietnuté. `update`
 * s podmienkou (`where`) pustí, rozhodne server.
 */
export const canUpdateField = (permissions: CollectionPermissions, field: string): boolean => {
  if (permissions === true) return true
  if (!permissions || !granted(permissions.update)) return false
  const fields = permissions.fields
  if (fields === true) return true
  const own = fields?.[field]
  if (own === true) return true
  return own !== undefined && granted(own.update)
}

/** Kalendárny deň „YYYY-MM-DD“ (vstup natívneho poľa dátumu, filtre). */
export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** Kalendárny deň „YYYY-MM-DD“ hodnoty dátumu v časovom pásme (bez neho v pásme prehliadača). */
export const dayOf = (value: unknown, timeZone?: string): string | undefined => {
  if (typeof value !== 'string' && !(value instanceof Date)) return undefined
  if (typeof value === 'string' && DAY_RE.test(value)) return value
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).formatToParts(date)
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

/**
 * Deň → hodnota poľa dátumu tak, ako ju zapíše formulár Payloadu pri `dayOnly`
 * (`DatePicker`: 12:00 UTC zvoleného dňa). Poludnie UTC je v Európe vždy ten istý deň, aj pri
 * zmene letného času.
 */
export const dayToISO = (day: string): string | undefined => {
  // Rok pod 1900 = rozpísaný rok v natívnom poli („0002“), nie skutočný dátum.
  if (!DAY_RE.test(day) || Number(day.slice(0, 4)) < 1900) return undefined
  const date = new Date(`${day}T12:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
    ? date.toISOString()
    : undefined
}

/** Dátum v bunke „3. 10. 2026“ (rovnaký na serveri aj v prehliadači, bez ICU rozdielov). */
export const formatDay = (value: unknown, timeZone?: string): string => {
  const day = dayOf(value, timeZone)
  if (!day) return ''
  const [y, m, d] = day.split('-').map(Number)
  return `${d}. ${m}. ${y}`
}

/**
 * Ukázať po uložení „Uložené do konceptu“? Áno, keď server zmenu nezverejnil, hoci dokument
 * už na webe je (rozpísaný koncept alebo stav z posledného vykreslenia už neplatí).
 */
export const announceDraft = (mode: string, status: DocStatus | undefined): boolean =>
  mode === 'draft' && status !== 'draft'
