/**
 * Skladanie URL odkazov z CMS. Bez Payload configu, aby sa dalo testovať
 * (tests/unit/links.test.ts).
 */
import type { SiteLinkKey } from '@/fields/link'
import type { Site } from '@/payload-types'

import { landingPath } from './pages'

/** Odkazovaná landing stránka: populated dokument (depth ≥ 1) alebo len id. */
type LinkedPage = number | object | null

/**
 * Cesta publikovanej stránky; id bez populate alebo koncept → null (odkaz by viedol na 404).
 * Rovnaké pravidlo pre tlačidlá (`resolveHref`) aj odkazy v texte (`Prose`).
 */
export const pageHref = (page: LinkedPage | undefined): string | null => {
  if (!page || typeof page !== 'object') return null
  const { slug, _status } = page as { slug?: unknown; _status?: unknown }
  return _status !== 'draft' && typeof slug === 'string' && slug ? landingPath(slug) : null
}

/**
 * URL odkazu: `siteLink` (kempy, 2 %, Facebook, Instagram) > `page` (landing stránka)
 * > `href`. Prázdna URL → null = odkaz sa nezobrazí.
 */
export const resolveHref = (
  link: { href?: string | null; siteLink?: SiteLinkKey | null; page?: LinkedPage },
  site: Pick<Site, 'links' | 'social'>,
): string | null => {
  if (link.siteLink) {
    const fromSite: Record<SiteLinkKey, string | null | undefined> = {
      kempy: site.links?.kempy,
      dane: site.links?.dane,
      facebook: site.social?.facebook,
      instagram: site.social?.instagram,
    }
    return fromSite[link.siteLink]?.trim() || null
  }
  if (link.page) return pageHref(link.page)
  return link.href?.trim() || null
}
