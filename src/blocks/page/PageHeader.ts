import { documentBlock } from '@gym-cms/admin-kit'
import type { Block } from 'payload'

import { imageRef } from '@/fields/imageRef'
import { pageHero } from '@/globals/shared'

import { anchorField, buttonsField } from './shared'

/**
 * Hlavička stránky `.ph` bez štatistík rozvrhu. Len ako prvý blok.
 * V admine je riadok bloku náhľad, formulár sa otvorí kliknutím (admin kit `documentBlock`).
 */
export const PageHeaderBlock: Block = documentBlock(
  {
    slug: 'pageHeader',
    interfaceName: 'PageHeaderBlock',
    labels: { singular: 'Hlavička stránky', plural: 'Hlavičky stránky' },
    admin: { disableBlockName: true },
    fields: [
      ...pageHero(),
      buttonsField(),
      imageRef({ name: 'image', label: 'Fotka', required: true }),
      anchorField(),
    ],
  },
  {
    kicker: 'crumb',
    title: 'title',
    text: 'lede',
    image: 'image.image',
    buttons: { path: 'buttons', label: 'label' },
  },
)
