import type { Block, BlockSlug } from 'payload'

import { CtaBandBlock } from './CtaBand'
import { PageHeaderBlock } from './PageHeader'
import { TextBlock } from './Text'

/**
 * Bloky landing stránok (spec docs/specs/2026-11-15-page-builder.md, kap. 4). Registrujú sa raz
 * v `payload.config.ts` (`blocks`) a pole `layout` ich odkazuje cez `blockReferences`.
 * Nový blok = definícia tu + adaptér v `src/components/blocks/RenderBlocks.tsx`.
 */
export const pageBlocks = [PageHeaderBlock, TextBlock, CtaBandBlock] satisfies Block[]

/** Slugy pre `blockReferences` (typ `BlockSlug` pochádza z vygenerovaných payload-types). */
export const PAGE_BLOCK_SLUGS = pageBlocks.map((b) => b.slug as BlockSlug)
