/**
 * Protokol „klik v náhľade otvorí pole“ (A5) medzi adminom a webom v iframe živého náhľadu.
 * Bez Reactu a Payloadu: importuje ho admin (provider) aj web (skript náhľadu, atribúty).
 *
 * Priebeh:
 * 1. web (iframe, draft mód) → admin: `ready`
 * 2. admin → web: `init` s dokumentom, ktorý sa práve upravuje, a názvami polí
 * 3. web → admin: `targets` (koľko textov dokumentu je v náhľade klikateľných)
 * 4. klik v náhľade → admin: `focus` (`kit:focus-field`) → admin otvorí a zafokusuje pole
 * 5. fokus poľa v admine → web: `highlight` (cesta alebo `null`) → rámik okolo textu
 *
 * Bezpečnosť: obe strany overujú `event.origin` aj `event.source`, `postMessage` ide vždy na
 * konkrétny origin (nikdy `'*'`). Cesta poľa je len dáta: overí sa tvarom (`isFieldPath`)
 * a do selektora ide iba cez `CSS.escape`.
 */

/** Atribút s cestou poľa vo formulári Payloadu (`hero.title`, `story.facts.0.value`). */
export const FIELD_ATTR = 'data-field'
/** Atribút s kľúčom dokumentu (`fieldDocKey`), ku ktorému text patrí. */
export const FIELD_DOC_ATTR = 'data-field-doc'

export const MESSAGE = {
  ready: 'kit:field-focus-ready',
  init: 'kit:field-focus-init',
  targets: 'kit:field-focus-targets',
  focus: 'kit:focus-field',
  highlight: 'kit:highlight-field',
  view: 'kit:field-focus-view',
} as const

/** Rozsah mierky náhľadu (web v šírke zariadenia zmenšený do plochy adminu). */
const MIN_SCALE = 0.05
const MAX_SCALE = 8

/** Dokument, ktorého texty sú na stránke: záznam kolekcie alebo global. */
export type FieldDoc = { collection: string; id: string | number } | { global: string }

export type FieldAttrs = { [FIELD_ATTR]: string; [FIELD_DOC_ATTR]: string }

/** Názvy polí pre štítok rámika: kľúč je cesta bez indexov riadkov (`schemaPathOf`). */
export type FieldLabelMap = Record<string, string>

export type FieldFocusMessage =
  | { type: typeof MESSAGE.ready }
  | { type: typeof MESSAGE.init; doc: string; labels: FieldLabelMap }
  | { type: typeof MESSAGE.targets; doc: string; count: number }
  | { type: typeof MESSAGE.focus; doc: string; path: string }
  | { type: typeof MESSAGE.highlight; doc: string; path: string | null }
  /** Mierka, ktorou admin zmenšuje iframe; rámik a štítok ju vyrovnajú, aby mali stálu veľkosť. */
  | { type: typeof MESSAGE.view; scale: number }

/** Kľúč dokumentu: `posts:12`, `global:home`. Rovnaký počíta admin z adresy editora. */
export const fieldDocKey = (doc: FieldDoc): string =>
  'global' in doc ? `global:${doc.global}` : `${doc.collection}:${doc.id}`

const MAX_PATH = 200
const MAX_DOC = 120
// Segmenty: názov poľa (písmeno/podčiarkovník + písmená, číslice, `_`) alebo index riadku.
const PATH_RE = /^[A-Za-z_][\w]*(?:\.(?:\d+|[A-Za-z_][\w]*))*$/
const DOC_RE = /^[\w-]+:[\w-]+$/

/** Platná cesta poľa Payloadu; všetko ostatné (selektory, skripty, prázdne) sa zahodí. */
export const isFieldPath = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_PATH && PATH_RE.test(value)

export const isFieldDoc = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_DOC && DOC_RE.test(value)

/** `data-field` atribúty textu; neplatná cesta → `undefined` (atribút sa nevykreslí). */
export const fieldAttrs = (doc: FieldDoc, path: string): FieldAttrs | undefined =>
  isFieldPath(path) ? { [FIELD_ATTR]: path, [FIELD_DOC_ATTR]: fieldDocKey(doc) } : undefined

/** Cesta bez indexov riadkov polí `array`/`blocks`: `story.facts.2.value` → `story.facts.value`. */
export const schemaPathOf = (path: string): string =>
  path
    .split('.')
    .filter((segment) => !/^\d+$/.test(segment))
    .join('.')

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

const cleanLabels = (value: unknown): FieldLabelMap | null => {
  if (!isRecord(value)) return null
  const out: FieldLabelMap = {}
  for (const [key, label] of Object.entries(value)) {
    if (isFieldPath(key) && typeof label === 'string') out[key] = label.slice(0, 120)
  }
  return out
}

/** Overí tvar prijatej správy; čokoľvek iné (aj správy Payloadu a iných skriptov) → `null`. */
export const parseFieldMessage = (data: unknown): FieldFocusMessage | null => {
  if (!isRecord(data) || typeof data.type !== 'string') return null
  switch (data.type) {
    case MESSAGE.ready:
      return { type: MESSAGE.ready }
    case MESSAGE.init: {
      const labels = cleanLabels(data.labels)
      return isFieldDoc(data.doc) && labels ? { type: MESSAGE.init, doc: data.doc, labels } : null
    }
    case MESSAGE.targets:
      return isFieldDoc(data.doc) && Number.isInteger(data.count) && (data.count as number) >= 0
        ? { type: MESSAGE.targets, doc: data.doc, count: data.count as number }
        : null
    case MESSAGE.focus:
      return isFieldDoc(data.doc) && isFieldPath(data.path)
        ? { type: MESSAGE.focus, doc: data.doc, path: data.path }
        : null
    case MESSAGE.highlight:
      return isFieldDoc(data.doc) && (data.path === null || isFieldPath(data.path))
        ? { type: MESSAGE.highlight, doc: data.doc, path: data.path }
        : null
    case MESSAGE.view:
      return typeof data.scale === 'number' &&
        Number.isFinite(data.scale) &&
        data.scale >= MIN_SCALE &&
        data.scale <= MAX_SCALE
        ? { type: MESSAGE.view, scale: data.scale }
        : null
    default:
      return null
  }
}

/**
 * Origin adresy (absolútnej alebo relatívnej k `base`); neplatná alebo iná ako http(s) → `null`.
 * Výsledok sa používa ako cieľ `postMessage` a na porovnanie s `event.origin`.
 */
export const originOf = (href: string | null | undefined, base?: string): string | null => {
  if (!href) return null
  try {
    const url = new URL(href, base)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.origin : null
  } catch {
    return null
  }
}

/** Správa je od očakávaného okna aj originu (ani jedno samo nestačí). */
export const isTrustedMessage = (
  event: { origin: string; source: unknown },
  expected: { origin: string | null; source: unknown },
): boolean =>
  !!expected.origin &&
  expected.origin !== 'null' &&
  event.origin === expected.origin &&
  !!expected.source &&
  event.source === expected.source

/** Selektor textov dokumentu (a voliteľne jednej cesty); hodnoty idú cez `escape` (`CSS.escape`). */
export const fieldSelector = (
  doc: string,
  path: string | null,
  escape: (value: string) => string,
): string =>
  `[${FIELD_DOC_ATTR}="${escape(doc)}"]` +
  (path === null ? `[${FIELD_ATTR}]` : `[${FIELD_ATTR}="${escape(path)}"]`)
