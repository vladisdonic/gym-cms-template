import { documentBlock } from '@gym-cms/admin-kit'
import type { Block, Field } from 'payload'

import { multilineText } from '@/fields/multilineText'
import { pageTextEditor } from '@/fields/richText'
import { eyebrow } from '@/globals/shared'

import { anchorField } from './shared'

/**
 * Textová sekcia: voliteľný nadpis sekcie a text ako v článku (H2, odseky, zoznamy, odkazy).
 * V admine je riadok bloku náhľad, formulár sa otvorí kliknutím (admin kit `documentBlock`).
 */
export const TextBlock: Block = documentBlock(
  {
    slug: 'text',
    interfaceName: 'TextBlock',
    labels: { singular: 'Text', plural: 'Texty' },
    admin: { disableBlockName: true },
    fields: [
      {
        ...eyebrow(),
        required: false,
        admin: { description: 'Voliteľné, napr. „01 — Program kempu“.' },
      } as Field,
      multilineText({ name: 'title', label: 'Nadpis' }),
      { name: 'content', label: 'Text', type: 'richText', editor: pageTextEditor, required: true },
      anchorField(),
    ],
  },
  { kicker: 'eyebrow', title: 'title', text: 'content' },
)
