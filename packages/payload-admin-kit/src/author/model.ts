/**
 * „Kto upravil“: čisté funkcie poľa `updatedBy` → unit testy. Pole nastaví len
 * hook; klient ani MCP ho nepodvrhnú (úprava cez MCP kľúč = vlastník kľúča).
 */
import type { Field } from 'payload'

/** Meno poľa autora poslednej úpravy (rovnaké v kolekcii aj vo verziách). */
export const UPDATED_BY = 'updatedBy'

export type AuthorId = string | number

/** Hodnota vzťahu (id alebo naplnený dokument) → id; inak `null`. */
export const authorId = (value: unknown): AuthorId | null => {
  if (typeof value === 'string' || typeof value === 'number') return value === '' ? null : value
  if (value && typeof value === 'object' && 'id' in value) return authorId(value.id)
  return null
}

/**
 * Nový autor: prihlásený používateľ z kolekcie `relationTo`. Zápis bez neho (seed, cron,
 * používateľ z inej kolekcie) autora nezmení. Hodnota z požiadavky sa nikdy nepoužije.
 */
export const nextAuthor = ({
  user,
  previous,
  relationTo,
}: {
  user: { id?: unknown; collection?: unknown } | null | undefined
  previous: unknown
  relationTo: string
}): AuthorId | null => {
  if (user && user.collection === relationTo) {
    const id = authorId(user.id)
    if (id !== null) return id
  }
  return authorId(previous)
}

/** Meno na zobrazenie: `name`, inak e-mail pred „@“. */
export const displayName = (user: { name?: unknown; email?: unknown }): string | null => {
  const name = typeof user.name === 'string' ? user.name.trim() : ''
  if (name) return name
  const email = typeof user.email === 'string' ? user.email.trim() : ''
  return email ? email.split('@')[0] || null : null
}

/** Má kolekcia pole autora (`kitEdit.updatedByField`)? */
export const hasAuthor = (fields: Field[]): boolean =>
  fields.some((field) => 'name' in field && field.name === UPDATED_BY)

/** Id z dotazu `?ids=1,2` (bez prázdnych a duplicít, najviac `max`). */
export const parseIds = (raw: unknown, max = 50): string[] => {
  if (typeof raw !== 'string') return []
  const ids = raw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => /^[\w-]{1,64}$/.test(id))
  return [...new Set(ids)].slice(0, max)
}

/** Id podľa typu id kolekcie: pri číselných len celé čísla (inak by dotaz v DB zlyhal). */
export const validIds = (ids: AuthorId[], idType: 'number' | 'text'): AuthorId[] =>
  idType === 'number'
    ? ids
        .map(String)
        .filter((id) => /^\d{1,15}$/.test(id))
        .map(Number)
    : ids.map(String)
