import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import React from 'react'

import { RenderBlocks } from '@/components/blocks/RenderBlocks'
import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { PreviewBar } from '@/components/layout/PreviewBar'
import { JsonLd } from '@/components/seo/JsonLd'
import { LANDING, NOT_FOUND } from '@/lib/copy'
import { docFields } from '@/lib/fieldFocus'
import { breadcrumbJsonLd } from '@/lib/jsonld'
import { glowAt, headerOf, landingPath } from '@/lib/pages'
import { cleanSlug, exitPreviewHref } from '@/lib/preview'
import { getPage, getPageSlugs, getSite } from '@/lib/queries'
import { firstText, notFoundMetadata, pageMetadata } from '@/lib/seo'
// Hlavička .ph a .sec-cta sú v trainings.css, .prose a .preview-bar v article.css; rozdelenie
// CSS podľa blokov je B3.
import '@/styles/subpage.css'
import '@/styles/trainings.css'
import '@/styles/article.css'
import '@/styles/landing.css'

type Params = { params: Promise<{ slug: string }> }

/**
 * Publikované stránky sa vygenerujú pri builde; nová stránka z CMS sa vyrenderuje pri prvej
 * návšteve a ďalej ide z cache (revalidáciu robí hook `revalidateSite`) — bez redeployu.
 * Statické routy (`/treningy`, `/blog` …) majú prednosť; ich slugy admin nepovolí (`isReservedSlug`).
 */
export const generateStaticParams = async () => (await getPageSlugs()).map((slug) => ({ slug }))
export const dynamicParams = true

/**
 * Koncept vidno len v `draftMode` — zapína ho `/next/preview?landing=…`. `getPage` je
 * `cache` podľa (slug, draft), metadáta aj stránka robia jeden dotaz.
 */
const load = async (slug: string) => {
  const { isEnabled: draft } = await draftMode()
  // Neplatný slug (`wp-login.php`, `.env` od robotov) → 404 bez dotazu do DB.
  return { draft, data: cleanSlug(slug) ? await getPage(slug, draft) : null }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const { draft, data } = await load(slug)
  if (!data) return notFoundMetadata(await getSite(), NOT_FOUND.eyebrow, NOT_FOUND.text)
  const { page, site } = data
  const header = headerOf(page)
  return pageMetadata({
    site,
    seo: page.seo,
    path: landingPath(page.slug),
    name: firstText(header?.title, page.title),
    description: header?.lede,
    noindex: draft,
  })
}

/** `/[slug]`: landing stránka z blokov (B1, spec docs/specs/2026-11-15-page-builder.md). */
export default async function LandingPage({ params }: Params) {
  const { slug } = await params
  const { draft, data } = await load(slug)
  if (!data) notFound()
  const { site, page } = data
  const f = await docFields('pages', page.id)
  const header = headerOf(page)

  return (
    <>
      {draft && <PreviewBar exitHref={exitPreviewHref(page.slug, 'landing')} />}
      {!draft && (
        <JsonLd
          data={breadcrumbJsonLd([
            { name: LANDING.crumbHome, path: '/' },
            { name: header?.crumb ?? page.title, path: landingPath(page.slug) },
          ])}
        />
      )}
      <Nav site={site} current={null} />
      <main id="obsah">
        <RenderBlocks blocks={page.layout} site={site} field={f} />
      </main>
      {/* Pätička pokračuje v striedaní glow za posledným blokom. */}
      <Footer site={site} glow={glowAt(page.layout.length)} />
    </>
  )
}
