import type { ArrayField, TextField, TextFieldSingleValidation } from 'payload'

import { linkFields } from '@/fields/link'
import { SLUG_RE } from '@/lib/pages'

/** `id`, ktoré na landing stránke už existujú (skip link na `main`, nadpisy blokov). */
const isTakenId = (id: string) => id === 'obsah' || id.startsWith('h-')

/**
 * Voliteľná kotva sekcie (`id`) pre odkazy `#…` z iných blokov alebo kampaní. Musí byť na
 * stránke jedinečná a nesmie kolidovať s `id` webu.
 */
export const anchorField = (): TextField => ({
  name: 'anchor',
  label: 'Kotva (#)',
  type: 'text',
  admin: { description: 'Voliteľné. Napr. „prihlaska“ → odkaz /letny-kemp#prihlaska.' },
  validate: ((value, { data }) => {
    if (!value) return true
    if (!SLUG_RE.test(value)) return 'Len malé písmená bez diakritiky, číslice a pomlčky.'
    if (isTakenId(value)) return 'Túto kotvu používa web. Zvoľ iný názov.'
    const layout = (data as { layout?: Array<{ anchor?: unknown }> }).layout ?? []
    const same = layout.filter((b) => b.anchor === value).length
    return same > 1 ? 'Rovnakú kotvu má na stránke aj iný blok.' : true
  }) satisfies TextFieldSingleValidation,
})

/** Tlačidlá bloku: text + Stránka alebo URL. Prvé je plné (`btn-solid`), ďalšie obrysové. */
export const buttonsField = ({
  min = 0,
  max = 2,
}: { min?: number; max?: number } = {}): ArrayField => ({
  name: 'buttons',
  label: 'Tlačidlá',
  type: 'array',
  minRows: min,
  maxRows: max,
  labels: { singular: 'Tlačidlo', plural: 'Tlačidlá' },
  admin: {
    description: 'Prvé tlačidlo je plné, druhé obrysové. Šípku pridá web.',
    initCollapsed: false,
  },
  fields: linkFields(),
})
