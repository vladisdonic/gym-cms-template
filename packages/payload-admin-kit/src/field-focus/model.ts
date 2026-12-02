/**
 * Čistá logika providera „klik v náhľade otvorí pole“ (A5): dokument z adresy editora, cesta
 * poľa → záložky, ktoré treba otvoriť, názvy polí pre štítok v náhľade. Bez DOM → unit testy.
 */
import { type KitI18n, translate } from '../shared/text'
import { type FieldLabelMap, fieldDocKey, isFieldDoc, isFieldPath } from './protocol'

/** Minimum z klientskeho configu poľa Payloadu, ktoré provider potrebuje. */
export type KitField = {
  type: string
  name?: string
  label?: unknown
  fields?: KitField[]
  tabs?: KitTab[]
  blocks?: KitBlock[]
  /** Bloky definované raz v `config.blocks` (slug alebo blok), napr. `pages.layout`. */
  blockReferences?: (string | KitBlock)[]
  labels?: { singular?: unknown; plural?: unknown }
}

export type KitBlock = { slug: string; labels?: { singular?: unknown }; fields?: KitField[] }

/** Bloky klientskeho configu podľa slugu (`config.blocksMap` Payloadu). */
export type KitBlocksMap = Record<string, KitBlock | undefined>

/** Všetky bloky poľa `blocks`: vlastné aj odkazované cez `blockReferences`. */
const blocksOf = (field: KitField, blocksMap: KitBlocksMap): KitBlock[] => [
  ...(field.blocks ?? []),
  ...(field.blockReferences ?? []).flatMap((ref) => {
    const block = typeof ref === 'string' ? blocksMap[ref] : ref
    return block ? [block] : []
  }),
]

export type KitTab = { name?: string; label?: unknown; fields?: KitField[] }

/** Záložka, ktorú treba otvoriť: index tlačidla a popisky všetkých záložiek (na nájdenie v DOM). */
export type TabStep = { index: number; labels: string[] }

/** Názvy polí, ktoré v ceste chýbajú (riadky, stĺpce, nepomenované záložky a skupiny). */
const LAYOUT = new Set(['row', 'collapsible', 'tabs'])

/** Upravovaný dokument: kľúč (`fieldDocKey`) a slug pre `getEntityConfig`. */
export type EditedDoc = { key: string; collectionSlug?: string; globalSlug?: string }

const safeDecode = (part: string) => {
  try {
    return decodeURIComponent(part)
  } catch {
    return ''
  }
}

/**
 * Dokument z adresy editora: `/admin/collections/posts/12` → `posts:12`, `/admin/globals/home`
 * → `global:home`. Iné obrazovky (zoznam, nový záznam, verzie, API) → `null`.
 */
export const docFromAdminPath = (pathname: string, adminRoute = '/admin'): EditedDoc | null => {
  const base = adminRoute.replace(/\/+$/, '')
  if (base && pathname !== base && !pathname.startsWith(`${base}/`)) return null
  const parts = pathname.slice(base.length).split('/').filter(Boolean).map(safeDecode)
  let doc: EditedDoc | null = null
  if (parts[0] === 'collections' && parts.length === 3 && parts[2] !== 'create') {
    doc = { key: fieldDocKey({ collection: parts[1], id: parts[2] }), collectionSlug: parts[1] }
  } else if (parts[0] === 'globals' && parts.length === 2) {
    doc = { key: fieldDocKey({ global: parts[1] }), globalSlug: parts[1] }
  }
  return doc && isFieldDoc(doc.key) ? doc : null
}

const labelOf = (field: KitField, i18n?: KitI18n): string =>
  (field.label !== false && translate(field.label, i18n)) || field.name || ''

const tabLabel = (tab: KitTab, i18n?: KitI18n): string =>
  translate(tab.label, i18n) || tab.name || ''

type Found = { tabs: TabStep[]; label: string }

/**
 * Nájde pole podľa cesty formulára a vráti záložky na ceste k nemu (zvonka dnu) a jeho názov
 * pre štítok („Úvod (video) · Titulok“). Nepomenované riadky, stĺpce a záložky sa v ceste
 * nepíšu, pomenované skupiny, záložky a polia `array`/`blocks` (+ index riadku) áno.
 */
export const findField = (
  fields: KitField[],
  path: string,
  i18n?: KitI18n,
  blocksMap: KitBlocksMap = {},
): Found | null => {
  if (!isFieldPath(path)) return null
  return walk(fields, path.split('.'), i18n, [], '', blocksMap)
}

const walk = (
  fields: KitField[],
  segments: string[],
  i18n: KitI18n | undefined,
  tabs: TabStep[],
  parent: string,
  blocksMap: KitBlocksMap,
): Found | null => {
  const [head, ...rest] = segments
  for (const field of fields) {
    if (field.type === 'tabs') {
      const all = (field.tabs ?? []).map((tab) => tabLabel(tab, i18n))
      for (const [index, tab] of (field.tabs ?? []).entries()) {
        const step = [...tabs, { index, labels: all }]
        const label = all[index] || parent
        const found = tab.name
          ? tab.name === head && rest.length > 0
            ? walk(tab.fields ?? [], rest, i18n, step, label, blocksMap)
            : null
          : walk(tab.fields ?? [], segments, i18n, step, label, blocksMap)
        if (found) return found
      }
      continue
    }
    if (!field.name || LAYOUT.has(field.type)) {
      // Riadok, stĺpec alebo skupina bez názvu: polia sú v ceste o úroveň vyššie.
      const label = field.type === 'collapsible' ? labelOf(field, i18n) || parent : parent
      const found = walk(field.fields ?? [], segments, i18n, tabs, label, blocksMap)
      if (found) return found
      continue
    }
    if (field.name !== head) continue
    if (rest.length === 0) {
      const own = labelOf(field, i18n)
      return { tabs, label: parent ? `${parent} · ${own}` : own }
    }
    const label = labelOf(field, i18n)
    if (field.type === 'group') {
      const found = walk(field.fields ?? [], rest, i18n, tabs, label, blocksMap)
      if (found) return found
    }
    if ((field.type === 'array' || field.type === 'blocks') && /^\d+$/.test(rest[0] ?? '')) {
      const inner = rest.slice(1)
      if (inner.length === 0) return { tabs, label }
      const lists =
        field.type === 'array'
          ? [field.fields ?? []]
          : blocksOf(field, blocksMap).map((block) => block.fields ?? [])
      for (const list of lists) {
        const found = walk(list, inner, i18n, tabs, label, blocksMap)
        if (found) return found
      }
    }
  }
  return null
}

/**
 * Názvy všetkých dátových polí (kľúč = cesta bez indexov riadkov) pre štítok rámika
 * v náhľade. Posiela sa webu v správe `init`.
 */
export const fieldLabelMap = (
  fields: KitField[],
  i18n?: KitI18n,
  blocksMap: KitBlocksMap = {},
): FieldLabelMap => {
  const out: FieldLabelMap = {}
  // Bloky na aktuálnej ceste: blok, ktorý cez `blockReferences` odkazuje sám na seba, by
  // inak rekurzíval donekonečna.
  const open = new Set<string>()
  const visit = (list: KitField[], prefix: string, parent: string) => {
    for (const field of list) {
      if (field.type === 'tabs') {
        for (const tab of field.tabs ?? []) {
          const label = tabLabel(tab, i18n) || parent
          visit(tab.fields ?? [], tab.name ? join(prefix, tab.name) : prefix, label)
        }
        continue
      }
      if (!field.name || LAYOUT.has(field.type)) {
        const label = field.type === 'collapsible' ? labelOf(field, i18n) || parent : parent
        visit(field.fields ?? [], prefix, label)
        continue
      }
      const path = join(prefix, field.name)
      const own = labelOf(field, i18n)
      out[path] = parent ? `${parent} · ${own}` : own
      if (field.type === 'group' || field.type === 'array') visit(field.fields ?? [], path, own)
      if (field.type === 'blocks') {
        for (const block of blocksOf(field, blocksMap)) {
          if (open.has(block.slug)) continue
          open.add(block.slug)
          visit(block.fields ?? [], path, own)
          open.delete(block.slug)
        }
      }
    }
  }
  visit(fields, '', '')
  return out
}

const join = (prefix: string, name: string) => (prefix ? `${prefix}.${name}` : name)

/**
 * Cesta poľa z `id` prvku formulára Payloadu (`field-hero__title` → `hero.title`). Polia
 * v drawri majú za cestou `-<hĺbka>` → `null` (nie sú súčasťou upravovaného dokumentu).
 */
export const pathFromFieldId = (id: string | null | undefined): string | null => {
  if (!id?.startsWith('field-')) return null
  const path = id.slice('field-'.length).replace(/__/g, '.')
  return isFieldPath(path) ? path : null
}

/** `id` prvku formulára pre cestu (rovnako ako `generateFieldID` Payloadu v hĺbke 1). */
export const fieldIdOf = (path: string): string => `field-${path.replace(/\./g, '__')}`
