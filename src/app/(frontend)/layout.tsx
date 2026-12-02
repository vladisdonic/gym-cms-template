import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import React from 'react'

import { DraftPreview } from '@/components/admin/DraftPreview'
import { SiteShell } from '@/components/layout/SiteShell'
import { JsonLd } from '@/components/seo/JsonLd'
import { siteGraphJsonLd } from '@/lib/jsonld'
import { getSchedule, getSite } from '@/lib/queries'
import { getActiveSlots } from '@/lib/schedule'
import { mediaUrl, siteMetadata } from '@/lib/seo'

/**
 * Predvolené metadáta: `metadataBase` = `NEXT_PUBLIC_SITE_URL`, titulok a popis zo
 * `site.seo`. Každá stránka skladá vlastné cez `pageMetadata` (`src/lib/seo.ts`).
 */
export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata(await getSite())
}

// Nav a pätičku renderuje každá stránka (aktívna položka, variant pätičky, HP má pätičku
// v sekcii Kontakt). `<html>`, štýly a MotionProvider sú v `SiteShell` (zdieľa ho 404).
// JSON-LD webu a klubu s otváracími hodinami z rozvrhu platného v deň vykreslenia (denný cron
// web pregeneruje).
// V draftMode (náhľad z adminu) `DraftPreview`: obnovenie stránky po uložení (A4) a klik na text
// otvorí jeho pole v admine (A5).
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [site, slots, { isEnabled: draft }] = await Promise.all([
    getSite(),
    getSchedule(),
    draftMode(),
  ])
  const graph = siteGraphJsonLd({
    site,
    slots: getActiveSlots(slots),
    image: mediaUrl(site.seo.ogImage),
  })
  return (
    <SiteShell head={<JsonLd data={graph} />}>
      {draft && <DraftPreview />}
      {children}
    </SiteShell>
  )
}
