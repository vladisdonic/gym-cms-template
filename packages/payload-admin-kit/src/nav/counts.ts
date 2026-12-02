/**
 * Krátka cache počtov záznamov v bočnom paneli. Nav sa vykresľuje na každej stránke adminu,
 * bez cache by každé kliknutie spustilo COUNT pre každú kolekciu. Platí na inštanciu servera;
 * zmena záznamu ju vymaže (hooky z `withNav`), na inej inštancii sa počet obnoví do TTL.
 */
export const COUNT_TTL_MS = 60_000

type Store = Map<string, { value: number; expires: number }>

// Na `globalThis`: hook (API route, server function) a Nav (stránka) môžu byť v rôznych
// bundloch Next.js, každý s vlastnou kópiou modulu — cache musí byť jedna na proces.
const holder = globalThis as typeof globalThis & { __kitNavCounts?: Store }
const store: Store = (holder.__kitNavCounts ??= new Map())

/** Kľúč podľa používateľa: počty závisia od jeho oprávnení. */
export const countKey = (
  user: { id?: unknown; collection?: unknown } | null | undefined,
  slug: string,
): string => `${String(user?.collection ?? '-')}:${String(user?.id ?? '-')}:${slug}`

export const readCount = (key: string, now = Date.now()): number | undefined => {
  const hit = store.get(key)
  if (!hit) return undefined
  if (hit.expires <= now) {
    store.delete(key)
    return undefined
  }
  return hit.value
}

export const writeCount = (key: string, value: number, now = Date.now()): void => {
  store.set(key, { value, expires: now + COUNT_TTL_MS })
}

/** Po zmene alebo zmazaní záznamu (hook) — ďalší Nav načíta čerstvé počty. */
export const clearCounts = (): void => {
  store.clear()
}
