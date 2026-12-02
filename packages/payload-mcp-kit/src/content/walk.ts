import type { Field } from 'payload'

import { labelText } from '../entities'
import {
  type BlockLookup,
  blockOf,
  type Container,
  isObject,
  itemKey,
  levelFields,
} from '../fields/paths'

/** Jeden text v dokumente: cesta pre patch_fields, čitateľná cesta podľa labelov a text. */
export type TextEntry = { path: string; labels: string[]; text: string }

const TEXT_TYPES = new Set(['text', 'textarea', 'email'])

/** Text Lexical stavu: textové uzly, bloky (ich textové polia) po riadkoch. */
export const lexicalText = (node: unknown): string => {
  if (!isObject(node)) return ''
  if (isObject(node.root)) return lexicalText(node.root)
  if (typeof node.text === 'string') return node.text
  const parts: string[] = []
  if ((node.type === 'block' || node.type === 'inlineBlock') && isObject(node.fields)) {
    for (const value of Object.values(node.fields)) if (typeof value === 'string') parts.push(value)
  }
  if (Array.isArray(node.children)) {
    const inline = node.children.every((c) => isObject(c) && typeof c.text === 'string')
    parts.push(node.children.map(lexicalText).join(inline ? '' : '\n'))
  }
  return parts.filter(Boolean).join('\n')
}

/**
 * Prejde dokument a vráti všetky textové hodnoty (text, textarea, richText) aj vo vnorených
 * skupinách, riadkoch a blokoch. Jadro `locate`; prepoužije ho kontrola obsahu v admine.
 */
export const walkTexts = (
  fields: Field[],
  data: Container,
  lookup: BlockLookup,
  prefix = '',
  labels: string[] = [],
): TextEntry[] =>
  levelFields(fields).flatMap((field): TextEntry[] => {
    const path = `${prefix}${field.name}`
    const value = data[field.name]
    const label = labelText(field.label) || field.name
    const here = [...labels, label]

    if (TEXT_TYPES.has(field.type)) {
      return typeof value === 'string' && value.trim() ? [{ path, labels: here, text: value }] : []
    }
    if (field.type === 'richText') {
      const text = lexicalText(value)
      return text.trim() ? [{ path, labels: here, text }] : []
    }
    if (field.type === 'group') {
      return isObject(value) ? walkTexts(field.fields, value, lookup, `${path}.`, here) : []
    }
    if ((field.type === 'array' || field.type === 'blocks') && Array.isArray(value)) {
      return value.flatMap((item: unknown, index) => {
        if (!isObject(item)) return []
        const key = itemKey(item, index)
        if (field.type === 'array') {
          return walkTexts(field.fields, item, lookup, `${path}.${key}.`, [
            ...here,
            `${index + 1}.`,
          ])
        }
        const block = blockOf(field, item.blockType, lookup)
        if (!block) return []
        const blockLabel = labelText(block.labels?.singular) || block.slug
        return walkTexts(block.fields, item, lookup, `${path}.${key}.`, [
          ...here,
          `${index + 1}. ${blockLabel}`,
        ])
      })
    }
    return []
  })

/** Porovnanie bez diakritiky a veľkosti písmen. */
export const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * Úryvok okolo prvého výskytu `needle` (už normalizovaného). Normalizácia môže zmeniť dĺžku
 * (rozložená diakritika, „İ“), preto sa pozícia mapuje späť na pôvodný text po znakoch.
 */
export const snippet = (text: string, needle: string, radius = 60): string | undefined => {
  const flat = text.replace(/\s+/g, ' ')
  let normalized = ''
  const origin: number[] = []
  let offset = 0
  for (const char of flat) {
    const part = normalize(char)
    for (let i = 0; i < part.length; i++) origin.push(offset)
    normalized += part
    offset += char.length
  }
  const found = normalized.indexOf(needle)
  if (found < 0 || needle.length === 0) return undefined
  const index = origin[found]
  const last = origin[found + needle.length - 1]
  const matchEnd = last + (flat.codePointAt(last)! > 0xffff ? 2 : 1)
  const start = Math.max(0, index - radius)
  const end = Math.min(flat.length, matchEnd + radius)
  return `${start > 0 ? '…' : ''}${flat.slice(start, end).trim()}${end < flat.length ? '…' : ''}`
}
