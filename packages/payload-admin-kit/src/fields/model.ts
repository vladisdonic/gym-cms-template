/** Čistá logika sady polí (bez Reactu a Payloadu), testy v `fields.test.ts`. */

/** Stav počítadla: `ok` v odporúčanom rozsahu (len s `min`), `over` nad maximom. */
export const counterState = (
  length: number,
  { min, max }: { min?: number; max: number },
): 'ok' | 'over' | undefined => {
  if (length > max) return 'over'
  if (min !== undefined && length >= min) return 'ok'
  return undefined
}

/** Počet znakov ako ho vidí človek (emoji a diakritika = 1). */
export const charLength = (value: unknown): number =>
  typeof value === 'string' ? [...value.normalize('NFC')].length : 0

/** Prefix URL: `example.com/` + voliteľná cesta (`blog/`), bez zdvojených lomítok. */
export const prefixText = (domain: string | undefined, path = ''): string => {
  const parts = [domain ?? '', path].map((p) => p.replace(/^\/+|\/+$/g, '')).filter(Boolean)
  return parts.length ? `${parts.join('/')}/` : '/'
}

/** Ďalšia hodnota steppera v medziach `min`/`max`; prázdne pole začína od `min` alebo 0. */
export const stepValue = (
  value: unknown,
  direction: -1 | 1,
  { step = 1, min, max }: { step?: number; min?: number; max?: number },
): number => {
  const current = typeof value === 'number' && Number.isFinite(value) ? value : null
  if (current === null) return min ?? 0
  const decimals = (String(step).split('.')[1] ?? '').length
  let next = Number((current + direction * step).toFixed(decimals))
  if (min !== undefined) next = Math.max(min, next)
  if (max !== undefined) next = Math.min(max, next)
  return next
}

/** Stepper ďalej nepôjde (hodnota na hranici). */
export const stepDisabled = (
  value: unknown,
  direction: -1 | 1,
  { min, max }: { min?: number; max?: number },
): boolean => {
  if (typeof value !== 'number') return false
  return direction < 0 ? min !== undefined && value <= min : max !== undefined && value >= max
}

/** Číslo riadku ako v návrhu: 01, 02 … */
export const rowNumberText = (index: number): string => String(index + 1).padStart(2, '0')

/** Prvý riadok textu (titulok riadku z textarea), orezaný. */
export const rowTitle = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const line = value.split('\n').find((l) => l.trim())
  return line?.trim() || undefined
}

/** Hodnota v objekte podľa cesty s bodkami (`photo.caption`). */
export const getPath = (data: unknown, path: string): unknown =>
  path
    .split('.')
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined,
      data,
    )

export const formatLabel = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  )
