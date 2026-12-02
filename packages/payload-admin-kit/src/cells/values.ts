/**
 * Čisté pomocníky buniek bez serverových importov — použiteľné aj v klientskych editoroch
 * (`cells/edit`). Serverové pomocníky (načítanie dokumentov) sú v `shared.ts`.
 */
import type { FlattenedField } from 'payload'

import { type KitI18n, translate } from '../shared/text'

type Doc = Record<string, unknown>
type Id = number | string

/** Popisok hodnoty selectu z `options` poľa; neznáma hodnota ostane ako text. */
export const optionLabel = (field: unknown, value: string, i18n?: KitI18n): string => {
  const options =
    field && typeof field === 'object' && 'options' in field && Array.isArray(field.options)
      ? (field.options as unknown[])
      : []
  for (const option of options) {
    if (option === value) return value
    if (option && typeof option === 'object' && 'value' in option && option.value === value) {
      return translate((option as { label?: unknown }).label, i18n) || value
    }
  }
  return value
}

/** ID z hodnoty relationship: ID, populovaný dokument alebo `{ relationTo, value }`. */
export const relationId = (value: unknown): Id | undefined => {
  if (typeof value === 'number' || (typeof value === 'string' && value !== '')) return value
  if (value && typeof value === 'object') {
    if ('value' in value && 'relationTo' in value) return relationId(value.value)
    if ('id' in value) return relationId(value.id)
  }
  return undefined
}

/** Hodnota na bodkovej ceste, napr. `photo.image`. */
export const valueAt = (doc: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in acc) return (acc as Doc)[key]
    return undefined
  }, doc)

/** Pole na bodkovej ceste vo `flattenedFields` (cez skupiny). */
export const fieldAt = (fields: FlattenedField[], path: string): FlattenedField | undefined => {
  const [name, ...rest] = path.split('.')
  const field = fields.find((f) => f.name === name)
  if (!field || rest.length === 0) return field
  return 'flattenedFields' in field ? fieldAt(field.flattenedFields, rest.join('.')) : undefined
}

/** URL obrázka z uploadu (náhľad adminu má prednosť); video a neobrázky nie. */
export const imageSrc = (upload: unknown): string | undefined => {
  if (!upload || typeof upload !== 'object') return undefined
  const media = upload as { mimeType?: unknown; thumbnailURL?: unknown; url?: unknown }
  if (typeof media.mimeType === 'string' && !media.mimeType.startsWith('image/')) return undefined
  if (typeof media.thumbnailURL === 'string' && media.thumbnailURL) return media.thumbnailURL
  return typeof media.url === 'string' && media.url ? media.url : undefined
}

/**
 * Id z DOM (`data-id`, kľúč karty) späť na typ Payloadu: číselné id (Postgres) ako číslo,
 * inak text. Výber Payloadu (`useSelection`) a REST ho porovnávajú s pôvodným typom.
 */
export const toDocId = (id: string): number | string => (/^\d+$/.test(id) ? Number(id) : id)
