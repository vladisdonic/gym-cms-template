import type { TypedUser } from 'payload'
import { cache } from 'react'

/**
 * Prihlásený používateľ aktuálneho requestu pre server komponenty, ktoré nedostávajú `req`
 * (bunky zoznamu). `React.cache` = jedna schránka na request (nie na proces), mimo vykresľovania
 * servera (testy) je vždy prázdna. Ukladá ho Nav — v strome je pred obsahom stránky.
 */
const holder = cache((): { user?: TypedUser | null } => ({}))

export const rememberRequestUser = (user: TypedUser | null | undefined): void => {
  holder().user = user ?? null
}

/** `undefined` = neznámy (treba `payload.auth`), `null` = neprihlásený. */
export const requestUser = (): TypedUser | null | undefined => holder().user
