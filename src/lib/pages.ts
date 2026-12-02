/**
 * Landing stránky z blokov (spec docs/specs/2026-11-15-page-builder.md). Bez aliasov `@/`
 * a bez závislostí: importuje ho konfigurácia Payloadu (validácia slugu) aj frontend.
 */
import type { Page, PageHeaderBlock } from '../payload-types'

import { LEGACY_REDIRECTS } from './redirects'

/**
 * Slugy, ktoré stránka mať nesmie: statické routy webu (majú v Next prednosť pred `/[slug]`,
 * stránka by na webe nebola vidieť), Payload a súbory v `src/app`. Úplnosť stráži
 * tests/unit/pages.test.ts.
 */
export const RESERVED_SLUGS = [
  'admin',
  'api',
  'next',
  'blog',
  'treningy',
  'prvy-trening',
  'sitemap',
  'robots',
  'opengraph-image',
  'twitter-image',
  'icon',
  'apple-icon',
  'favicon',
  'media',
  // OAuth metadáta MCP (src/app/.well-known)
  '.well-known',
] as const

/**
 * Prvé segmenty starých URL (301 v `next.config.ts` bežia pred routami → stránka by bola
 * nedostupná): `/kontakt`, `/treneri`, `/page/…` …
 */
const LEGACY_SEGMENTS = new Set(
  LEGACY_REDIRECTS.map((r) => r.source.split('/')[1]).filter((s) => s && !s.startsWith(':')),
)

/** `/:year(\d{4})/:path*` — archív starého blogu presmeruje každý štvorciferný segment. */
const LEGACY_YEAR = /^\d{4}$/

export const isReservedSlug = (slug: string): boolean => {
  const value = slug.trim().toLowerCase()
  return (
    (RESERVED_SLUGS as readonly string[]).includes(value) ||
    LEGACY_SEGMENTS.has(value) ||
    LEGACY_YEAR.test(value)
  )
}

/** Verejná cesta landing stránky. */
export const landingPath = (slug: string) => `/${slug}`

/** Forest glow sekcie podľa poradia bloku: striedavo vpravo a vľavo, prvý vpravo. */
export const glowAt = (index: number): 'r' | 'l' => (index % 2 === 0 ? 'r' : 'l')

/** Hlavička stránky (môže byť len prvý blok); pre metadáta, OG obrázok a drobčekovú navigáciu. */
export const headerOf = (page: Pick<Page, 'layout'>): PageHeaderBlock | null => {
  const first = page.layout?.[0]
  return first?.blockType === 'pageHeader' ? first : null
}

/** Slug (`toSlug`) aj kotva sekcie: malé písmená, číslice a pomlčky. */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
