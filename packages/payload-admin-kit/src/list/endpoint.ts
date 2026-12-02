/**
 * Spoločné kúsky endpointov zoznamu (`kit/patch`, `kit/reorder`): odpoveď, telo požiadavky,
 * kontrola id a preklad chyby Payloadu na hlášku a stav.
 */
import type { PayloadRequest } from 'payload'

export const json = (body: unknown, status = 200) => Response.json(body, { status })

/** Neprihlásený používateľ → 401, inak `null`. */
export const requireUser = (req: PayloadRequest): Response | null =>
  req.user ? null : json({ error: 'Neprihlásený používateľ.' }, 401)

/** JSON telo požiadavky; neplatné alebo chýbajúce = `undefined`. */
export const readBody = async (req: PayloadRequest): Promise<unknown> => {
  try {
    return await req.json?.()
  } catch {
    return undefined
  }
}

export const isId = (value: unknown): value is number | string =>
  (typeof value === 'number' && Number.isFinite(value)) ||
  (typeof value === 'string' && value !== '')

/**
 * Chyba operácie Payloadu → hláška a HTTP stav. Chyby validácie polí (`data.errors`) majú
 * prednosť pred všeobecnou správou, zámok dokumentu nesie 423, oprávnenie 403.
 */
export const errorOf = (
  error: unknown,
  fallback = 'Zmenu sa nepodarilo uložiť.',
): { error: string; status: number } => {
  const err = error as { status?: unknown; message?: unknown; data?: { errors?: unknown } }
  const status = typeof err?.status === 'number' ? err.status : 500
  const fieldErrors = Array.isArray(err?.data?.errors)
    ? (err.data.errors as Array<{ message?: unknown }>)
        .map((e) => (typeof e.message === 'string' ? e.message : ''))
        .filter(Boolean)
    : []
  const message =
    fieldErrors.length > 0
      ? fieldErrors.join(' ')
      : typeof err?.message === 'string' && err.message
        ? err.message
        : fallback
  return { error: message, status }
}
