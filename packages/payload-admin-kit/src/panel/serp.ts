/**
 * Náhľad výsledku v Googli: titulok, adresa a popis tak, ako ich skladá web
 * (`src/lib/seo.ts` → `pageMetadata` v projekte), a verdikt dĺžky. Bez Reactu → unit testy;
 * zhodu s webom overuje test projektu (tests/unit/seo.test.ts).
 */
import type { SerpSource } from './types'

/** Odporúčané dĺžky vo výsledkoch vyhľadávania (rovnaké ako počítadlá polí SEO). */
export const SERP_LIMITS = { title: { min: 30, max: 60 }, description: { min: 120, max: 160 } }

/** Prvý neprázdny text; viac riadkov a medzier zlúči do jednej medzery (ako web). */
export const firstText = (...values: unknown[]): string | undefined => {
  for (const value of values) {
    const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
    if (text) return text
  }
  return undefined
}

/** „Tréningy“ → „Tréningy — Gym Starter“ podľa šablóny s `%s` (kópia webu, kit ho neimportuje). */
export const applyTitleTemplate = (
  template: string | null | undefined,
  title: string | null | undefined,
): string => {
  const t = title ?? ''
  const tpl = template ?? '%s'
  return tpl.includes('%s') ? tpl.replace('%s', t) : `${t} ${tpl}`.trim()
}

/** Hodnota zdroja: cesta, alebo cesta s podmienkou (`layout.0.title`, ak je blok hlavička). */
export const sourceValue = (get: (path: string) => unknown, source: SerpSource): unknown => {
  if (typeof source === 'string') return get(source)
  if (source.when && get(source.when.path) !== source.when.equals) return undefined
  return get(source.path)
}

/** Cesty, ktoré náhľad číta z formulára (pre selektor `useFormFields`). */
export const sourcePaths = (sources: SerpSource[]): string[] =>
  sources.flatMap((s) => (typeof s === 'string' ? [s] : [s.path, ...(s.when ? [s.when.path] : [])]))

/** Titulok výsledku: `seo.title` → názov stránky → predvolený titulok, v šablóne webu. */
export const serpTitle = ({
  custom,
  names,
  defaultTitle,
  template,
}: {
  custom: unknown
  names: unknown[]
  defaultTitle?: unknown
  template?: string | null
}): string => {
  const own = firstText(custom)
  const name = firstText(...names)
  return applyTitleTemplate(template, own ?? name ?? firstText(defaultTitle))
}

/** Popis výsledku: `seo.description` → záloha kolekcie → predvolený popis; bez zástupných miest. */
export const serpDescription = ({
  custom,
  fallbacks,
  siteDefault,
  isPlaceholder = () => false,
}: {
  custom: unknown
  fallbacks: unknown[]
  siteDefault?: unknown
  isPlaceholder?: (text: string) => boolean
}): string =>
  firstText(
    ...[custom, ...fallbacks, siteDefault].filter((v) => !isPlaceholder(String(v ?? ''))),
  ) ?? ''

/** Adresa ako v Googli: `example.com › blog › clanok`; úvod len doména. */
export const serpCrumbs = (
  domain: string | undefined,
  prefix: string | undefined,
  slug: unknown,
) => {
  const host = (domain ?? '').replace(/^https?:\/\//, '').replace(/\/+$/, '')
  const parts = `${prefix ?? ''}${typeof slug === 'string' ? slug.trim() : ''}`
    .split('/')
    .filter(Boolean)
  return [host, ...parts].filter(Boolean).join(' › ')
}

/** Orezanie ako vo výsledkoch: najviac `max` znakov, na hranici slova, s „…“. */
export const clip = (text: string, max: number): string => {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—|-]+$/, '')}…`
}

export type SerpVerdict = 'ok' | 'titleLong' | 'titleShort' | 'descriptionLong' | 'descriptionShort'

/** Verdikt dĺžky z vykreslených textov (titulok so šablónou, popis po zálohách). */
export const serpVerdict = (
  title: string,
  description: string,
  limits = SERP_LIMITS,
): SerpVerdict => {
  if (title.length > limits.title.max) return 'titleLong'
  if (title.length < limits.title.min) return 'titleShort'
  if (description.length > limits.description.max) return 'descriptionLong'
  if (description.length < limits.description.min) return 'descriptionShort'
  return 'ok'
}

/** Počet znakov do textu verdiktu (`{count}`): titulok pri verdikte titulku, inak popis. */
export const verdictCount = (verdict: SerpVerdict, title: string, description: string): number =>
  verdict.startsWith('title') ? title.length : description.length
