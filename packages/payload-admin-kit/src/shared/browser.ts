/** Spoločné pomocníky kitu pre prehliadač (admin aj skript náhľadu na webe). */

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

/**
 * `localStorage`, ak je dostupné. Samotný prístup môže hodiť výnimku (zablokované cookies,
 * Safari v súkromnom režime), preto try/catch.
 */
export const safeStorage = (): StorageLike | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/** Uložený prepínač (`'1'` / `'0'`); bez záznamu alebo pri chybe úložiska `fallback`. */
export const readFlag = (storage: StorageLike | null, key: string, fallback: boolean): boolean => {
  try {
    const value = storage?.getItem(key)
    if (value === '1') return true
    if (value === '0') return false
    return fallback
  } catch {
    return fallback
  }
}

export const saveFlag = (storage: StorageLike | null, key: string, value: boolean): void => {
  try {
    storage?.setItem(key, value ? '1' : '0')
  } catch {
    // plné alebo zablokované úložisko: stav platí len do obnovenia stránky
  }
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
