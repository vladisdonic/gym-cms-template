import type { Field, GlobalConfig } from 'payload'

import { anyone, authenticated } from '@/access'
import { multilineText } from '@/fields/multilineText'
import { revalidateGlobalAfterChange } from '@/hooks/revalidateSite'
import { ADMIN } from '@/lib/copy'

type GlobalOptions = Pick<GlobalConfig, 'slug' | 'fields'> & {
  label: string
  description?: string
  /** Skupina v bočnom paneli adminu (predvolene „Stránky“). */
  group?: string
}

/** Global obsahu webu: verejné čítanie, úprava editor | admin, revalidácia webu. */
export const contentGlobal = ({
  slug,
  label,
  description,
  group = ADMIN.groups.pages,
  fields,
}: GlobalOptions): GlobalConfig => ({
  slug,
  label,
  admin: { group, description },
  access: { read: anyone, update: authenticated },
  hooks: { afterChange: [revalidateGlobalAfterChange] },
  fields,
})

/** Číslo a názov sekcie, napr. „01 — Príbeh klubu“ (celé červené). */
export const eyebrow = (name = 'eyebrow'): Field => ({
  name,
  label: 'Nadpis sekcie (číslo — názov)',
  type: 'text',
  required: true,
})

/** Hlavička sekcie: eyebrow, nadpis (s riadkami) a voliteľný text. */
export const sectionHead = ({ text = true }: { text?: boolean } = {}): Field[] => [
  eyebrow(),
  multilineText({ name: 'title', label: 'Nadpis', required: true }),
  ...(text ? [{ name: 'text', label: 'Text', type: 'textarea' } satisfies Field] : []),
]

/** Hlavička podstránky: drobčeková navigácia, thajský nápis, nadpis, úvod. */
export const pageHero = (): Field[] => [
  {
    type: 'row',
    fields: [
      {
        name: 'crumb',
        label: 'Drobčeková navigácia',
        type: 'text',
        required: true,
        admin: { description: 'Za „Gym Starter / “.' },
      },
      {
        name: 'thai',
        label: 'Thajský nápis',
        type: 'text',
        admin: { description: 'Dekoratívny, nečíta sa čítačkou.' },
      },
    ],
  },
  multilineText({ name: 'title', label: 'Nadpis', required: true }),
  { name: 'lede', label: 'Úvodný text', type: 'textarea', required: true },
]

/** Pole jednoduchých textov `[{ text }]` (pravidlá, čo si zobrať, kroky trasy). */
export const textList = (
  name: string,
  label: string,
  { min, max }: { min?: number; max?: number } = {},
): Field => ({
  name,
  label,
  type: 'array',
  minRows: min,
  maxRows: max,
  labels: { singular: 'Položka', plural: 'Položky' },
  fields: [{ name: 'text', label: 'Text', type: 'textarea', required: true, admin: { rows: 2 } }],
})

/** Text tlačidla (šípku „→“ pridáva komponent, nepíše sa sem). */
export const buttonLabel = (name: string, label: string): Field => ({
  name,
  label,
  type: 'text',
  required: true,
  admin: { description: 'Bez šípky — tú pridá web.' },
})
