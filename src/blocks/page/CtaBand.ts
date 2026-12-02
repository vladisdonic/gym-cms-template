import { documentBlock } from '@gym-cms/admin-kit'
import type { Block } from 'payload'

import { multilineText } from '@/fields/multilineText'

import { anchorField, buttonsField } from './shared'

/**
 * Pás s výzvou `.cta-band`: popis, nadpis a 1–2 tlačidlá.
 * V admine je riadok bloku náhľad, formulár sa otvorí kliknutím (admin kit `documentBlock`).
 */
export const CtaBandBlock: Block = documentBlock(
  {
    slug: 'ctaBand',
    interfaceName: 'CtaBandBlock',
    labels: { singular: 'Výzva (CTA pás)', plural: 'Výzvy (CTA pás)' },
    admin: { disableBlockName: true },
    fields: [
      {
        name: 'kicker',
        label: 'Horný popis',
        type: 'text',
        admin: { description: 'Malý text nad nadpisom, napr. „Prvý tréning“.' },
      },
      multilineText({ name: 'title', label: 'Nadpis', required: true }),
      {
        ...buttonsField({ min: 1 }),
        admin: {
          description:
            'Prvé tlačidlo je plné, druhé obrysové. Na telefón: URL „tel:+421…“. Šípku pridá web.',
        },
      },
      anchorField(),
    ],
  },
  { kicker: 'kicker', title: 'title', buttons: { path: 'buttons', label: 'label' } },
)
