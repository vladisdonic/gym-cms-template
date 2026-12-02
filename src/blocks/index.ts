import type { Block } from 'payload'

import { imageRef } from '@/fields/imageRef'

/** Bloky v texte článku: umiestnenie v texte presne ako v návrhu. */

export const GalleryBlock: Block = {
  slug: 'gallery',
  interfaceName: 'GalleryBlock',
  labels: { singular: 'Galéria', plural: 'Galérie' },
  fields: [
    {
      name: 'items',
      label: 'Fotky',
      type: 'array',
      required: true,
      minRows: 1,
      labels: { singular: 'Fotka', plural: 'Fotky' },
      fields: [
        imageRef({ name: 'photo', label: 'Fotka', required: true }),
        {
          name: 'wide',
          label: 'Na celú šírku',
          type: 'checkbox',
        },
      ],
    },
  ],
}

export const PullQuoteBlock: Block = {
  slug: 'pullQuote',
  interfaceName: 'PullQuoteBlock',
  labels: { singular: 'Citát', plural: 'Citáty' },
  fields: [
    {
      name: 'quote',
      label: 'Citát',
      type: 'textarea',
      required: true,
      admin: { description: 'Vrátane úvodzoviek „…“.' },
    },
    {
      name: 'cite',
      label: 'Autor citátu',
      type: 'text',
      admin: { description: 'Napr. „— Meno, tréner Gym Starter“.' },
    },
  ],
}

export const ResultsBlock: Block = {
  slug: 'results',
  interfaceName: 'ResultsBlock',
  labels: { singular: 'Výsledky', plural: 'Výsledky' },
  fields: [
    {
      name: 'rows',
      label: 'Zápasy',
      type: 'array',
      required: true,
      minRows: 1,
      labels: { singular: 'Zápas', plural: 'Zápasy' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'fighter', label: 'Zápasník', type: 'text', required: true },
            { name: 'category', label: 'Kategória', type: 'text' },
            { name: 'result', label: 'Výsledok', type: 'text' },
          ],
        },
      ],
    },
  ],
}

export const postBlocks = [GalleryBlock, PullQuoteBlock, ResultsBlock]
