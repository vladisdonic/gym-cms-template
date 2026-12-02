/** Logika zoznamov bez Reactu a Payloadu (unit testy): uložené zobrazenie, radenie, formát. */
import type { ListViewClientProps } from 'payload'

import type { AdminKitGalleryOptions, ListView } from './types'

/**
 * Voľba zobrazenia je v cookie, aby ju poznal aj server: v tabuľke nenačíta karty galérie
 * ani počty filtrov. Názov bez dvojbodky (RFC 6265).
 */
export const viewCookie = (collectionSlug: string) =>
  `kit-list-view-${collectionSlug.replace(/[^\w-]/g, '_')}`

export const parseView = (value: unknown): ListView | undefined =>
  value === 'gallery' || value === 'table' ? value : undefined

/** Zobrazenie z hlavičky / `document.cookie` (`a=1; b=2`); neznáme = `undefined`. */
export const cookieView = (cookies: string, collectionSlug: string): ListView | undefined => {
  const name = viewCookie(collectionSlug)
  for (const part of cookies.split(';')) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) return parseView(value.join('='))
  }
  return undefined
}

/**
 * Čo ukázať: galériu len keď ju server vykreslil (má jej dáta), inak do nového načítania
 * pôvodnú tabuľku; tabuľka Payloadu je vždy k dispozícii.
 */
export const shownView = (view: ListView, serverView: ListView): ListView =>
  view === 'gallery' ? serverView : view

/**
 * Načítať stránku znova po prepnutí? Na galériu, keď server jej dáta nenačítal; na tabuľku,
 * keď galéria ukazuje zmeny, ktoré tabuľka zo servera ešte nemá (`stale`).
 */
export const needsRefresh = (next: ListView, serverView: ListView, stale: boolean): boolean =>
  next === 'gallery' ? serverView !== 'gallery' : stale

/** Hodnota pre `document.cookie`: celý admin, rok. */
export const viewCookieValue = (collectionSlug: string, view: ListView) =>
  `${viewCookie(collectionSlug)}=${view}; Path=/; Max-Age=31536000; SameSite=Lax`

/** Radí sa vzostupne podľa poľa? (Payload: `pole` vzostupne, `-pole` zostupne.) */
export const isAscending = (sort: unknown, field: string): boolean =>
  (Array.isArray(sort) ? sort[0] : sort) === field

/** Prepnutie „Najnovšie“ ↔ „Najstaršie“. */
export const toggledSort = (sort: unknown, field: string): string =>
  isAscending(sort, field) ? `-${field}` : field

/** Dátum karty: „12. novembra 2026“ v jazyku adminu. */
export const formatDate = (value: unknown, language?: string, timeZone?: string): string => {
  if (typeof value !== 'string' && !(value instanceof Date)) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value : ''
  return new Intl.DateTimeFormat(language || undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(date)
}

/** Cesta v URL náhľadu: `blog/` + slug → `/blog/slug`. */
export const docPath = (slug: unknown, prefix = ''): string | undefined => {
  if (typeof slug !== 'string' || slug === '') return undefined
  return `/${prefix.replace(/^\/+/, '')}${slug}`
}

/**
 * Polia, ktoré karta galérie číta z dokumentu (`select` dotazu galérie). Celé polia najvyššej
 * úrovne (`cover.image` → `cover`): zoznam pri `enableListViewSelectAPI` načíta len stĺpce.
 */
export const gallerySelect = (
  gallery: AdminKitGalleryOptions,
  { useAsTitle, drafts }: { useAsTitle?: string; drafts: boolean },
): Record<string, true> =>
  Object.fromEntries(
    [
      useAsTitle && useAsTitle !== 'id' ? useAsTitle : undefined,
      drafts ? '_status' : undefined,
      gallery.image,
      gallery.category,
      gallery.date,
      gallery.excerpt,
      gallery.author,
      gallery.url?.field,
    ]
      .filter((path): path is string => Boolean(path))
      .map((path) => [path.split('.')[0], true]),
  )

/** Props, ktoré Payload posiela svojmu `DefaultListView` (bez serverových: payload, user …). */
const CLIENT_KEYS = [
  'AfterList',
  'AfterListTable',
  'beforeActions',
  'BeforeList',
  'BeforeListTable',
  'collectionSlug',
  'columnState',
  'Description',
  'disableBulkDelete',
  'disableBulkEdit',
  'disableQueryPresets',
  'enableRowSelections',
  'hasCreatePermission',
  'hasDeletePermission',
  'hasTrashPermission',
  'listMenuItems',
  'newDocumentURL',
  'queryPreset',
  'queryPresetPermissions',
  'renderedFilters',
  'resolvedFilterOptions',
  'Table',
  'viewType',
] as const satisfies ReadonlyArray<keyof ListViewClientProps>

export const clientProps = (props: ListViewClientProps): ListViewClientProps =>
  Object.fromEntries(
    CLIENT_KEYS.filter((key) => key in props).map((key) => [key, props[key]]),
  ) as unknown as ListViewClientProps
