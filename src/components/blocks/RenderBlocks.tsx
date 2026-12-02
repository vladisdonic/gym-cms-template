import React from 'react'

import { type FieldFn, within } from '@/lib/fieldFocus'
import { glowAt } from '@/lib/pages'
import type { Site } from '@/payload-types'

import { CtaBandBlock } from './CtaBandBlock'
import { PageHeaderBlock } from './PageHeaderBlock'
import { TextBlock } from './TextBlock'
import type { PageBlock } from './types'

/**
 * Bloky landing stránky. Každý adaptér vykreslí jednu `<section>` ako priame dieťa
 * `<main>`; glow sa strieda podľa poradia. Nový blok bez vetvy v `switch` je chyba
 * typecheck (`never`); neznámy typ za behu (napr. starý koncept) sa preskočí.
 */
export function RenderBlocks({
  blocks,
  site,
  field,
}: {
  blocks: PageBlock[]
  site: Site
  /** `data-field` dokumentu stránky (`docFields('pages', id)`). */
  field: FieldFn
}) {
  return blocks.map((block, index) => {
    const key = block.id ?? index
    const props = { index, glow: glowAt(index), site, field: within(field, `layout.${index}`) }
    switch (block.blockType) {
      case 'pageHeader':
        return <PageHeaderBlock key={key} {...props} block={block} />
      case 'text':
        return <TextBlock key={key} {...props} block={block} />
      case 'ctaBand':
        return <CtaBandBlock key={key} {...props} block={block} />
      default: {
        const exhaustive: never = block
        void exhaustive
        return null
      }
    }
  })
}
