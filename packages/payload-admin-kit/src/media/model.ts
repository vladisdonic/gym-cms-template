/** Logika knižnice médií bez Reactu a Payloadu (unit testy). */
import type { Where } from 'payload'

import type { AdminKitMediaLabels, MediaCounts, MediaFilter, MediaItem, MediaKind } from './types'

export const mediaKind = (mimeType: unknown): MediaKind => {
  if (typeof mimeType !== 'string') return 'document'
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  return 'document'
}

/**
 * Podmienka zoznamu pre filter. `like` Payloadu hľadá podreťazec (bez ohľadu na veľkosť
 * písmen), `image/` teda zachytí všetky obrázky. Dokumenty = `application/…` (PDF, Office,
 * ZIP): `not_like` adapter Postgresu v Payloade 3.93 ignoruje (vráti všetko).
 * „Bez popisu“ = len obrázky: odznak aj editor alt textu v detaile sú len pri obrázkoch.
 */
export const mediaWhere = (filter: MediaFilter, altField = 'alt'): Where => {
  switch (filter) {
    case 'image':
      return { mimeType: { like: 'image/' } }
    case 'video':
      return { mimeType: { like: 'video/' } }
    case 'document':
      return { mimeType: { like: 'application/' } }
    case 'noAlt':
      return {
        and: [
          { mimeType: { like: 'image/' } },
          { or: [{ [altField]: { exists: false } }, { [altField]: { equals: '' } }] },
        ],
      }
    default:
      return {}
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** `or: [{ and: [X] }]` alebo `or: [X]` (tvar z panela Filtre) → X. */
const unwrap = (where: Record<string, unknown>): unknown => {
  const keys = Object.keys(where)
  if (keys.length !== 1) return where
  const only = where[keys[0]]
  if ((keys[0] === 'or' || keys[0] === 'and') && Array.isArray(only) && only.length === 1) {
    return isObject(only[0]) ? unwrap(only[0]) : only[0]
  }
  return where
}

const FILTERS: MediaFilter[] = ['image', 'video', 'document', 'noAlt']

/**
 * Ktorý filter je aktívny: bez podmienok = „Všetko“, presne podmienka niektorého filtra
 * (aj obalená panelom Filtre) = ten filter, iné podmienky = žiadny.
 */
export const mediaFilterOf = (where: unknown, altField = 'alt'): MediaFilter | null => {
  if (!isObject(where) || Object.keys(where).length === 0) return 'all'
  const value = JSON.stringify(unwrap(where))
  return (
    FILTERS.find((filter) => JSON.stringify(unwrap(mediaWhere(filter, altField))) === value) ?? null
  )
}

const UNITS = ['B', 'kB', 'MB', 'GB', 'TB'] as const

/**
 * Veľkosť súboru v desiatkovej sústave ako v návrhu: „312 kB“, „18,4 MB“, „1,2 GB“ —
 * B a kB celé, od MB jedno desatinné miesto pod 100.
 */
export const formatBytes = (bytes: unknown, language?: string): string => {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return ''
  let value = bytes
  let unit = 0
  while (value >= 1000 && unit < UNITS.length - 1) {
    value /= 1000
    unit++
  }
  const digits = unit < 2 || value >= 100 ? 0 : 1
  const number = new Intl.NumberFormat(language || undefined, {
    maximumFractionDigits: digits,
  }).format(value)
  return `${number} ${UNITS[unit]}`
}

/** Typ súboru do meta riadku: `image/jpeg` → „JPG“, inak prípona názvu. */
export const fileType = (mimeType: unknown, filename?: unknown): string => {
  const sub = typeof mimeType === 'string' ? (mimeType.split('/')[1] ?? '') : ''
  const clean = sub.replace(/^svg\+xml$/, 'svg').replace(/^jpeg$/, 'jpg')
  if (clean && /^[a-z0-9]+$/i.test(clean)) return clean.toUpperCase()
  const ext = typeof filename === 'string' ? filename.split('.').pop() : undefined
  return ext && ext !== filename ? ext.toUpperCase() : ''
}

const isSize = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0

/** „4032 × 3024“ alebo prázdny reťazec. */
export const dimensions = (width: unknown, height: unknown): string =>
  isSize(width) && isSize(height) ? `${width} × ${height}` : ''

/** Meta riadok dlaždice: „JPG · 4032 × 3024“, video „MP4 · Video“. */
export const fileMeta = (
  doc: { mimeType?: unknown; filename?: unknown; width?: unknown; height?: unknown },
  videoLabel: string,
): string => {
  const kind = mediaKind(doc.mimeType)
  const second = kind === 'video' ? videoLabel : dimensions(doc.width, doc.height)
  return [fileType(doc.mimeType, doc.filename), second].filter(Boolean).join(' · ')
}

/** „1 súbor“, „3 súbory“, „312 súborov“ (desatinné a 0 = množné „súborov“). */
export const filesCount = (
  count: number,
  words: AdminKitMediaLabels['files'],
  language?: string,
): string => {
  const rule = new Intl.PluralRules(language || 'sk').select(count)
  const word = rule === 'one' ? words.one : rule === 'few' ? words.few : words.many
  return `${new Intl.NumberFormat(language || undefined).format(count)} ${word}`
}

type Size = { url?: unknown; width?: unknown }

/** Šírky vygenerovaných veľkostí (len tie s URL), bez duplicít, vzostupne. */
export const sizeWidths = (sizes: unknown): number[] => {
  if (!isObject(sizes)) return []
  const widths = Object.values(sizes as Record<string, Size>)
    .filter((size) => isObject(size) && typeof size.url === 'string' && isSize(size.width))
    .map((size) => size.width as number)
  return [...new Set(widths)].sort((a, b) => a - b)
}

/** Náhľad do detailu: najmenšia veľkosť aspoň `min` px, inak originál. */
export const previewUrl = (
  doc: { sizes?: unknown; url?: unknown },
  min = 640,
): string | undefined => {
  const sizes = isObject(doc.sizes) ? Object.values(doc.sizes as Record<string, Size>) : []
  const candidates = sizes
    .filter((s) => isObject(s) && typeof s.url === 'string' && s.url && isSize(s.width))
    .sort((a, b) => (a.width as number) - (b.width as number))
  const pick = candidates.find((s) => (s.width as number) >= min)
  if (pick) return pick.url as string
  return typeof doc.url === 'string' && doc.url ? doc.url : undefined
}

/** Percento 0–100 zaokrúhlené na celé. */
export const clampPercent = (value: number): number =>
  Math.round(Math.min(100, Math.max(0, Number.isFinite(value) ? value : 50)))

/** Bod záujmu z polohy ukazovateľa v obdĺžniku obrázka. */
export const focalFromPoint = (
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): { x: number; y: number } => ({
  x: clampPercent(rect.width > 0 ? ((clientX - rect.left) / rect.width) * 100 : 50),
  y: clampPercent(rect.height > 0 ? ((clientY - rect.top) / rect.height) * 100 : 50),
})

/** Posun bodu záujmu šípkou: 1 %, so Shiftom 10 %; iný kláves = `null`. */
export const focalStep = (key: string, shift: boolean): [number, number] | null => {
  const step = shift ? 10 : 1
  switch (key) {
    case 'ArrowLeft':
      return [-step, 0]
    case 'ArrowRight':
      return [step, 0]
    case 'ArrowUp':
      return [0, -step]
    case 'ArrowDown':
      return [0, step]
    default:
      return null
  }
}

/** Uložený bod záujmu (`focalX`/`focalY` Payloadu), predvolene stred. */
export const focalOf = (doc: { focalX?: unknown; focalY?: unknown }): { x: number; y: number } => ({
  x: clampPercent(typeof doc.focalX === 'number' ? doc.focalX : 50),
  y: clampPercent(typeof doc.focalY === 'number' ? doc.focalY : 50),
})

/** Text pre čítačku: „62 % zľava, 38 % zhora“. */
export const focalText = (template: string, x: number, y: number): string =>
  template.replace('{x}', String(x)).replace('{y}', String(y))

/** Obrázok bez popisu (odznak „Bez popisu“ na dlaždici; aj samé medzery). */
export const missingAlt = (item: Pick<MediaItem, 'kind' | 'alt'>): boolean =>
  item.kind === 'image' && item.alt.trim() === ''

/** Obrázok, ktorý ráta filter „Bez popisu“ na serveri (`mediaWhere('noAlt')`: alt prázdny). */
const countedAsNoAlt = (item: Pick<MediaItem, 'kind' | 'alt'>): boolean =>
  item.kind === 'image' && item.alt === ''

/** Uložená zmena dlaždice z detailu (alt text, bod záujmu). */
export type MediaPatch = { alt?: string; focal?: { x: number; y: number } }

/**
 * Dlaždice a počty po uložení v detaile bez nového načítania stránky: zmenené dlaždice
 * a počet „Bez popisu“ rovnako ako na serveri (`countedAsNoAlt`, nie odznak `missingAlt`).
 */
export const patchMedia = (
  items: readonly MediaItem[],
  counts: MediaCounts,
  patches: Readonly<Record<string, MediaPatch>>,
): { items: MediaItem[]; counts: MediaCounts } => {
  let noAlt = 0
  const next = items.map((item) => {
    const patch = patches[item.id]
    if (!patch) return item
    const merged = { ...item, ...patch }
    if (patch.alt !== undefined) {
      noAlt += Number(countedAsNoAlt(merged)) - Number(countedAsNoAlt(item))
    }
    return merged
  })
  return {
    items: next,
    counts:
      counts && noAlt !== 0 ? { ...counts, noAlt: Math.max(0, counts.noAlt + noAlt) } : counts,
  }
}
