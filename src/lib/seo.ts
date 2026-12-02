/**
 * Metadáta stránok: titulok zo šablóny `site.seo`, popis, canonical, Open Graph
 * a Twitter karta. OG obrázok pridáva `opengraph-image.tsx` v segmente stránky.
 */
import type { AdminKitPanelSeoOptions } from '@gym-cms/admin-kit'
import type { Metadata } from 'next'

import type { Media, Site } from '@/payload-types'

import { NAV } from './copy'
import { isIndexable } from './indexing'
import { siteUrl } from './preview'

export const OG_LOCALE = 'sk_SK'

/** Názov značky pre `og:site_name` a JSON-LD (logo v nav má rovnaký `alt`). */
export const SITE_NAME = NAV.logoAlt

/** Skupina `seo` na stránkových globaloch a článkoch (`fields/seo.ts`). */
export type SeoFields =
  | {
      title?: string | null
      description?: string | null
      ogImage?: number | Media | null
    }
  | null
  | undefined

type SiteSeo = Pick<Site, 'seo'>

/** Prvý neprázdny text; viac riadkov a medzier zlúči do jednej medzery. */
export const firstText = (...values: Array<string | null | undefined>): string | undefined => {
  for (const value of values) {
    const text = value?.replace(/\s+/g, ' ').trim()
    if (text) return text
  }
  return undefined
}

/**
 * Zástupné miesto zo seedu (docs/placeholdery.md): „[… doplní klub …]“, „[… overí klub.]“,
 * „[overiť]“ alebo krátke polia „[Meno autora]“, „[cena]“, „[dátum]“, „[Podmienky …]“ …
 * Bežný text v zátvorkách („[video v článku]“) nie je zástupné miesto. Test v seed-copy
 * overuje, že pravidlo pokrýva každé zástupné miesto zo seedu.
 */
const PLACEHOLDER_RE =
  /\[(?:[^\]]*(?:doplní|overí|overiť)[^\]]*|(?:meno|cena|dátum|kategória|výhra|citát|dni a čas|neobmedzene|podmienky)(?:[\s,.:/][^\]]*)?)\]/iu

/** Text so zástupným miestom z CMS, napr. „[Meno autora]“ alebo „… [Výsledky doplní klub.]“. */
export const hasPlaceholder = (value: string | null | undefined): boolean =>
  PLACEHOLDER_RE.test(value ?? '')

/**
 * Ako `firstText`, ale preskočí texty so zástupným miestom — do vyhľadávačov a JSON-LD
 * nepatria (na stránke ostávajú viditeľné, kým ich klub nedoplní, docs/placeholdery.md).
 */
export const realText = (...values: Array<string | null | undefined>): string | undefined =>
  firstText(...values.filter((value) => !hasPlaceholder(value)))

/** „Tréningy“ → „Tréningy — Gym Starter“ podľa `site.seo.titleTemplate` („%s“). */
export const applyTitleTemplate = (
  template: string | null | undefined,
  title: string | null | undefined,
): string => {
  const t = title ?? ''
  const tpl = template ?? '%s'
  return tpl.includes('%s') ? tpl.replace('%s', t) : `${t} ${tpl}`.trim()
}

/** Absolútna adresa stránky na `NEXT_PUBLIC_SITE_URL`; úvod s lomkou na konci. */
export const absoluteUrl = (path: string): string =>
  /^https?:\/\//.test(path) ? path : `${siteUrl()}${path.startsWith('/') ? path : `/${path}`}`

/** Absolútna URL súboru z Médií (lokálne `/api/media/file/…`, s R2 už absolútna). */
export const mediaUrl = (media: number | Media | null | undefined): string | null => {
  if (!media || typeof media !== 'object' || !media.url) return null
  return absoluteUrl(media.url)
}

/** Dokument z Médií z `imageRef` alebo priamo z uploadu; id bez depth = null. */
export const mediaOf = (
  value: { image?: number | Media | null } | number | Media | null | undefined,
): Media | null => {
  if (!value || typeof value !== 'object') return null
  if ('filename' in value || 'url' in value) return value as Media
  const image = (value as { image?: number | Media | null }).image
  return image && typeof image === 'object' ? image : null
}

type PageMetaInput = {
  site: SiteSeo
  seo?: SeoFields
  /** Cesta stránky („/treningy“), z nej canonical a `og:url`. */
  path: string
  /** Názov stránky do šablóny (`seo.title` má prednosť). */
  name?: string
  /** Úvod: celý titulok bez šablóny (`seo.title` → `site.seo.defaultTitle`). */
  home?: boolean
  /** Popis, ak `seo.description` chýba (perex, lede); posledná záloha `site.seo.description`. */
  description?: string | null
  noindex?: boolean
  article?: { publishedTime?: string; modifiedTime?: string; authors?: string[] }
}

/**
 * Kompletné metadáta stránky. `openGraph` a `twitter` sa v Next nezlučujú s rodičom
 * (prepíšu ho celé), preto sa skladajú vždy celé tu.
 */
export const pageMetadata = ({
  site,
  seo,
  path,
  name,
  home = false,
  description,
  noindex = false,
  article,
}: PageMetaInput): Metadata => {
  const custom = firstText(seo?.title)
  const title = home
    ? (custom ?? site.seo.defaultTitle)
    : applyTitleTemplate(site.seo.titleTemplate, custom ?? name ?? site.seo.defaultTitle)
  const desc = realText(seo?.description, description, site.seo.description)
  const url = absoluteUrl(path)

  return {
    title: { absolute: title },
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      type: article ? 'article' : 'website',
      locale: OG_LOCALE,
      siteName: SITE_NAME,
      url,
      title,
      description: desc,
      ...(article && {
        publishedTime: article.publishedTime,
        modifiedTime: article.modifiedTime,
        authors: article.authors,
      }),
    },
    twitter: { card: 'summary_large_image', title, description: desc },
    robots: noindex || !isIndexable() ? { index: false, follow: false } : undefined,
  }
}

/**
 * Predvolené metadáta webu (frontend layout aj `global-not-found`): `metadataBase`, titulok so
 * šablónou, popis, OG locale, `noindex` mimo ostrej domény.
 */
export const siteMetadata = (site: SiteSeo): Metadata => ({
  metadataBase: new URL(siteUrl()),
  title: { default: site.seo.defaultTitle, template: site.seo.titleTemplate },
  description: realText(site.seo.description),
  openGraph: { type: 'website', locale: OG_LOCALE, siteName: SITE_NAME },
  twitter: { card: 'summary_large_image' },
  robots: isIndexable() ? undefined : { index: false, follow: false },
})

/** Najnovší z dátumov (ISO reťazce z Payloadu) pre `lastModified`; prázdne sa ignorujú. */
export const latest = (...dates: Array<string | null | undefined>): Date | undefined => {
  const times = dates
    .filter((d): d is string => Boolean(d))
    .map((d) => new Date(d).getTime())
    .filter(Number.isFinite)
  return times.length ? new Date(Math.max(...times)) : undefined
}

/**
 * Metadáta 404: titulok zo šablóny, bez canonical; `noindex` pridá Next sám (404). Okrem
 * `not-found.tsx` ich vracia aj stránka, ktorá volá `notFound()` (catch-all, neznámy článok) —
 * inak klient po hydratácii prepíše titulok predvoleným z layoutu.
 */
export const notFoundMetadata = (site: SiteSeo, title: string, description: string): Metadata => ({
  title: { absolute: applyTitleTemplate(site.seo.titleTemplate, title) },
  description,
  // `noindex` pridá Next sám; bez druhej <meta name="robots"> zo `siteMetadata`.
  robots: null,
})

const PAGE_HEADER = { path: 'layout.0.blockType', equals: 'pageHeader' }

/**
 * Náhľad výsledku v Googli v admine (admin kit `panel.seo`): rovnaký reťazec záloh
 * ako `pageMetadata` na stránkach článku (`blog/[slug]`) a landing stránky (`[slug]`, hlavička
 * len ako prvý blok — `headerOf`). Zhodu overuje tests/unit/seo.test.ts.
 */
export const SERP_PREVIEW = {
  fields: ['seo'],
  collections: {
    posts: { name: ['title'], description: ['excerpt'] },
    pages: {
      name: [{ path: 'layout.0.title', when: PAGE_HEADER }, 'title'],
      description: [{ path: 'layout.0.lede', when: PAGE_HEADER }],
    },
  },
  site: {
    global: 'site',
    defaultTitle: 'seo.defaultTitle',
    titleTemplate: 'seo.titleTemplate',
    description: 'seo.description',
  },
  placeholder: { source: PLACEHOLDER_RE.source, flags: PLACEHOLDER_RE.flags },
} satisfies AdminKitPanelSeoOptions
