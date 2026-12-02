/**
 * Čistá logika hover karty na vzťahu: id vybranej hodnoty, polia na načítanie,
 * dáta karty a riadky počtov z „Použité na webe“. Bez Reactu → unit testy.
 */
import { uploadRef, valueAt } from '../edit/model'
import type { UsageResponse } from '../usage/types'
import type { RelationCard, RelationHoverLabels } from './types'

/** Id vybranej hodnoty jednoduchého vzťahu (číslo, reťazec, dokument); inak `null`. */
export const relationId = (value: unknown): string | null => {
  if (typeof value === 'number' || (typeof value === 'string' && value)) return String(value)
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id: unknown }).id
    return typeof id === 'number' || typeof id === 'string' ? String(id) : null
  }
  return null
}

/** Query REST: len polia karty (`select`), hĺbka 1 kvôli fotke (iné vzťahy sa nenačítajú). */
export const cardQuery = (title: string, image?: string, subtitle?: string): string => {
  const params = new URLSearchParams({ depth: '1' })
  for (const path of [title, image, subtitle]) {
    if (!path) continue
    params.set(`select[${path.split('.').join('][')}]`, 'true')
  }
  return params.toString()
}

/** Iniciály pre kartu bez fotky („Peter Tréner“ → „VS“). */
export const initials = (title: string): string =>
  title
    .split(/\s+/)
    .filter((part) => /^\p{L}/u.test(part))
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')

/** Riadky počtov: zlúčené skupiny („Termíny rozvrhu · 3“), inak súčet „Použité na webe · N“. */
export const usageCounts = (
  usage: UsageResponse | null,
  labels: Pick<RelationHoverLabels, 'used'>,
): string[] => {
  if (!usage || usage.total === 0) return []
  const groups = usage.items.filter((item) => item.kind === 'group')
  if (groups.length) return groups.map((g) => `${g.title} · ${g.count ?? 0}`)
  return [labels.used.replace('{count}', String(usage.total))]
}

/** Dáta karty z dokumentu (hĺbka 1) a odpovede „Použité na webe“. */
export const relationCard = (
  doc: Record<string, unknown>,
  {
    title,
    image,
    subtitle,
    href,
    usage,
    labels,
  }: {
    title: string
    image?: string
    subtitle?: string
    href: string
    usage: UsageResponse | null
    labels: Pick<RelationHoverLabels, 'used'>
  },
): RelationCard => {
  const name = valueAt(doc, title)
  const sub = subtitle ? valueAt(doc, subtitle) : undefined
  const src = image ? uploadRef(valueAt(doc, image))?.src : undefined
  return {
    title: typeof name === 'string' && name.trim() ? name.trim() : `#${String(doc.id ?? '')}`,
    ...(typeof sub === 'string' && sub.trim() ? { subtitle: sub.trim() } : {}),
    ...(src ? { image: src } : {}),
    href,
    counts: usageCounts(usage, labels),
  }
}
