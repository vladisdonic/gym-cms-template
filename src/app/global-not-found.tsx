import type { Metadata } from 'next'
import React from 'react'

import { NotFoundView } from '@/components/layout/NotFoundView'
import { SiteShell } from '@/components/layout/SiteShell'
import { NOT_FOUND } from '@/lib/copy'
import { getSite } from '@/lib/queries'
import { notFoundMetadata, siteMetadata } from '@/lib/seo'

/**
 * 404 pre neznáme URL (SEO). Dva root layouty — `(frontend)` a `(payload)` — nemajú spoločný
 * `app/not-found`, preto `experimental.globalNotFound`: Next ju vráti priamo na úrovni routingu
 * s plným HTML zo servera (catch-all `[...rest]` s `notFound()` dával v Next 16 prázdnu kostru
 * `__next_error__` a obsah dokreslil až klient). `/admin/*` a `/api/*` majú vlastné route.
 *
 * Obchádza layouty → `SiteShell` (štýly, fonty) a predvolené metadáta skladá sama. Dynamicky,
 * aby nav a pätička sedeli s CMS bez redeployu.
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite()
  return {
    ...siteMetadata(site),
    ...notFoundMetadata(site, NOT_FOUND.eyebrow, NOT_FOUND.text),
  }
}

export default async function GlobalNotFound() {
  return (
    <SiteShell>
      <NotFoundView site={await getSite()} />
    </SiteShell>
  )
}
