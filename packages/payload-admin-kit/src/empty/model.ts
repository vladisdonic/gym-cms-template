/**
 * Prázdne stavy zoznamov.
 * Čisté rozhodnutie, ktorý stav ukázať.
 */
export type EmptyKind = 'empty' | 'noResults'

/**
 * Filter s aspoň jednou podmienkou s hodnotou. Payload po odstránení posledného riadku filtra
 * nechá `{ or: [] }` a nový riadok má hodnotu `undefined` — ani jedno server nefiltruje.
 */
export const hasConditions = (where: unknown): boolean => {
  if (!where || typeof where !== 'object') return false
  return Object.entries(where as Record<string, unknown>).some(([key, value]) =>
    key === 'and' || key === 'or'
      ? Array.isArray(value) && value.some(hasConditions)
      : Boolean(value) &&
        typeof value === 'object' &&
        Object.values(value as object).some((v) => v !== undefined && v !== null && v !== ''),
  )
}

/**
 * - prázdna kolekcia: 0 záznamov a nič nehľadám ani nefiltrujem,
 * - žiadne výsledky: 0 záznamov s hľadaním alebo filtrom,
 * - inak nič (záznamy sú, alebo len stránka za koncom zoznamu).
 */
export const emptyKind = ({
  totalDocs,
  docs,
  search,
  where,
}: {
  totalDocs: number | undefined
  docs: number | undefined
  search?: string
  where?: unknown
}): EmptyKind | null => {
  if (docs === undefined || docs > 0 || (totalDocs ?? 0) > 0) return null
  return search?.trim() || hasConditions(where) ? 'noResults' : 'empty'
}
