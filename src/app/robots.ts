import type { MetadataRoute } from 'next'

import { absoluteUrl } from '@/lib/seo'

/**
 * `/robots.txt`: API (súbory a dáta) a styleguide sa neprehľadávajú. Admin a náhľad
 * konceptov zámerne **nie sú** v `Disallow` — crawler si ich musí stiahnuť, aby videl
 * `X-Robots-Tag: noindex` (`src/lib/indexing.ts`); zakázaná URL by sa z cudzieho odkazu
 * mohla zaindexovať bez obsahu.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api', '/_styleguide'] },
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
