/** Spoločné textové pomocníky kitu (Nav, prehľad, bunky). Bez Reactu a Payloadu → unit testy. */

/** Minimum z `I18nClient`, ktoré kit potrebuje (jazyk a `t` pre popisky-funkcie). */
export type KitI18n = {
  language?: string
  fallbackLanguage?: string | false
  /** `TFunction` Payloadu; odovzdáva sa ďalej popiskom-funkciám. */
  t?: unknown
}

/** Popisok z configu Payloadu (`string`, `{ sk, en }`, funkcia) → text v jazyku adminu. */
export const translate = (label: unknown, i18n?: KitI18n): string => {
  if (typeof label === 'string') return label
  if (typeof label === 'function') {
    const out: unknown = label({ i18n, t: i18n?.t ?? ((key: string) => key) })
    return typeof out === 'string' ? out : ''
  }
  if (label && typeof label === 'object') {
    const byLang = label as Record<string, unknown>
    const fallback = i18n?.fallbackLanguage || 'en'
    const text =
      byLang[i18n?.language ?? ''] ?? byLang[fallback] ?? Object.values(byLang).find(Boolean)
    return typeof text === 'string' ? text : ''
  }
  return ''
}

/**
 * Iniciály pre avatar: prvé písmeno prvého a posledného slova, tituly s bodkou („Ing.“) sa
 * preskočia. E-mail bez mena („jan.novak@…“) sa rozdelí podľa časti pred zavináčom.
 */
export const initials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean)
  let use = words.filter((w) => !w.endsWith('.') && /\p{L}/u.test(w))
  if (use.length === 0) use = words
  if (use.length === 1 && use[0].includes('@')) {
    use = use[0]
      .split('@')[0]
      .split(/[._-]+/)
      .filter(Boolean)
  }
  if (use.length === 0) return '?'
  const first = Array.from(use[0])[0] ?? ''
  const last = use.length > 1 ? (Array.from(use[use.length - 1])[0] ?? '') : ''
  return (first + last).toLocaleUpperCase()
}

/** Slovenský tvar podľa počtu: 1 → `one`, 2–4 → `few`, inak `many` („1 pole“, „3 polia“, „5 polí“). */
export const pluralSk = (count: number, one: string, few: string, many: string): string =>
  count === 1 ? one : count >= 2 && count <= 4 ? few : many
