/**
 * Čistá logika dialógu publikovania: vyplnenosť polí pre kontroly, zmenené polia oproti
 * verzii na webe, adresy. Bez Reactu a DOM → unit testy.
 */
import type { KitField } from '../field-focus/model'
import { type KitI18n, pluralSk, translate } from '../shared/text'
import type { AdminKitPublishLabels } from './types'

type LexicalNode = { text?: unknown; children?: LexicalNode[]; type?: unknown }

/** Uzly bez vlastného obsahu, ktoré nemajú deti (zalomenie, tabulátor). */
const EMPTY_LEAVES = new Set(['linebreak', 'tab'])

/**
 * Obsah = text, alebo uzol bez detí, ktorý nie je len zalomenie (blok, obrázok, čiara).
 * Kontajnery (odsek, nadpis, citát, zoznam, odkaz) sa rátajú, len ak majú obsah ich deti —
 * prázdny nadpis či prázdna položka zoznamu nie je text článku.
 */
const lexicalHasContent = (node: LexicalNode): boolean => {
  if (typeof node.text === 'string') return node.text.trim().length > 0
  if (Array.isArray(node.children)) return node.children.some(lexicalHasContent)
  return typeof node.type === 'string' && !EMPTY_LEAVES.has(node.type)
}

/** Je pole vyplnené? Text bez medzier, číslo, nenulové pole, Lexical s textom, objekt. */
export const isFilled = (value: unknown): boolean => {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim().length > 0
  if (typeof value === 'number' || typeof value === 'boolean') return true
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'object') {
    const root = (value as { root?: LexicalNode }).root
    if (root && typeof root === 'object') return lexicalHasContent(root)
    return Object.values(value).some(isFilled)
  }
  return false
}

/** Hodnota na ceste `seo.title` v dátach formulára. */
export const valueAt = (data: unknown, path: string): unknown =>
  path
    .split('.')
    .reduce<unknown>(
      (value, key) =>
        value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined,
      data,
    )

/** Polia, ktoré Payload pridáva sám, a polia bez obsahu sa do porovnania nerátajú. */
const SKIP = new Set(['id', 'createdAt', 'updatedAt', '_status', 'deletedAt'])
const LAYOUT = new Set(['row', 'collapsible'])

export type DataField = { name: string; label: string }

/** Polia na najvyššej úrovni dát (aj z riadkov, collapsible a nepomenovaných záložiek). */
export const dataFields = (fields: KitField[], i18n?: KitI18n): DataField[] =>
  fields.flatMap((field): DataField[] => {
    if (field.type === 'ui') return []
    if (field.type === 'tabs') {
      return (field.tabs ?? []).flatMap((tab) =>
        tab.name
          ? [{ name: tab.name, label: translate(tab.label, i18n) || tab.name }]
          : dataFields(tab.fields ?? [], i18n),
      )
    }
    if (LAYOUT.has(field.type) || !field.name) return dataFields(field.fields ?? [], i18n)
    if (SKIP.has(field.name)) return []
    return [{ name: field.name, label: translate(field.label, i18n) || field.name }]
  })

/**
 * Hodnota na porovnanie: bez prázdnych kľúčov (null, '', undefined — formulár a uložená verzia
 * ich zapisujú rôzne), kľúče zoradené, vzťahy ako ID.
 */
export const normalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.length > 0 ? value.map(normalize) : undefined
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => [k, normalize(v)] as const)
      .filter(([, v]) => v !== null && v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
    return entries.length > 0 ? Object.fromEntries(entries) : undefined
  }
  return value === '' ? undefined : value
}

const same = (a: unknown, b: unknown) =>
  JSON.stringify(normalize(a) ?? null) === JSON.stringify(normalize(b) ?? null)

/** Názvy polí, ktorých hodnota sa líši od verzie na webe (v poradí formulára). */
export const changedFields = (
  fields: DataField[],
  current: Record<string, unknown>,
  published: Record<string, unknown>,
): string[] =>
  fields.filter(({ name }) => !same(current[name], published[name])).map(({ label }) => label)

/** „1 zmenené pole“, „3 zmenené polia“, „5 zmenených polí“ (slovenské tvary). */
export const changedCount = (
  count: number,
  labels: Pick<AdminKitPublishLabels, 'changedOne' | 'changedFew' | 'changedMany'>,
): string => `${count} ${pluralSk(count, labels.changedOne, labels.changedFew, labels.changedMany)}`

/** Adresa dokumentu pod nadpisom: `example.com/blog/slug`; bez slugu prázdna. */
export const publicUrl = (
  domain: string | undefined,
  url: { prefix: string } | undefined,
  slug: unknown,
): string => {
  if (!url || typeof slug !== 'string' || !slug) return ''
  return `${domain ?? ''}/${url.prefix}${slug}`
}

/** Porovnanie verzií Payloadu: `to` oproti `from` (verzia na webe). */
export const compareHref = ({
  adminRoute,
  collection,
  id,
  to,
  from,
}: {
  adminRoute: string
  collection: string
  id: string | number
  to: string | number
  from?: string | number
}): string => {
  const base = `${adminRoute.replace(/\/+$/, '')}/collections/${collection}/${encodeURIComponent(String(id))}/versions/${encodeURIComponent(String(to))}`
  return from === undefined ? base : `${base}?versionFrom=${encodeURIComponent(String(from))}`
}
