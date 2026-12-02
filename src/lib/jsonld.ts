/**
 * Štruktúrované dáta: web (`WebSite`) a klub (`ExerciseGym`, podtyp
 * `LocalBusiness`) s otváracími hodinami odvodenými z rozvrhu v jednom `@graph`, článok ako
 * `BlogPosting`, navigačná cesta podstránok (`BreadcrumbList`) a časté otázky (`FAQPage`).
 * Texty so zástupným miestom (`[…]`) sa vynechajú.
 * Čisté funkcie — dáta dostanú z fetcherov, výstup vkladá `components/seo/JsonLd`.
 */
import type { Post, Site } from '@/payload-types'

import { SEO } from './copy'
import { siteUrl } from './preview'
import type { Slot, Weekday } from './schedule'
import { absoluteUrl, firstText, realText, SITE_NAME } from './seo'

const CONTEXT = 'https://schema.org'

const DAY_NAMES: Record<Weekday, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
}

export type OpeningHours = {
  '@type': 'OpeningHoursSpecification'
  dayOfWeek: string
  opens: string
  closes: string
}

const toMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** Minúty od polnoci → „HH:MM“; tréning cez polnoc sa uzavrie o 23:59. */
const fromMinutes = (minutes: number): string => {
  const clamped = Math.min(minutes, 23 * 60 + 59)
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Otváracie hodiny z rozvrhu: pre každý deň s tréningom prvý začiatok → posledný koniec
 * (začiatok + `durationMinutes`). Očakáva sloty platné v daný deň (`getActiveSlots`).
 */
export const openingHours = (slots: readonly Slot[]): OpeningHours[] => {
  const days = new Map<Weekday, { opens: number; closes: number }>()
  for (const slot of slots) {
    const start = toMinutes(slot.time)
    const end = start + (slot.training.durationMinutes || 0)
    const day = days.get(slot.weekday)
    days.set(slot.weekday, {
      opens: Math.min(day?.opens ?? start, start),
      closes: Math.max(day?.closes ?? end, end),
    })
  }
  return [...days.entries()]
    .sort(([a], [b]) => a - b)
    .map(([weekday, { opens, closes }]) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: DAY_NAMES[weekday],
      opens: fromMinutes(opens),
      closes: fromMinutes(closes),
    }))
}

/** Typ klubu v JSON-LD (graf layoutu aj vydavateľ článku — rovnaké `@id`, rovnaký typ). */
const CLUB_TYPE = 'ExerciseGym'

/** `@id` klubu — naň sa odkazuje web a vydavateľ článku. */
export const clubId = () => `${siteUrl()}/#klub`

/** `@id` webu (`WebSite`) — Google z neho berie názov webu vo výsledkoch. */
export const websiteId = () => `${siteUrl()}/#web`

/** Logo z `/public` (nie z CMS, ). */
export const LOGO_PATH = '/logo.png'

type ClubSite = Pick<
  Site,
  'legalName' | 'address' | 'phone' | 'email' | 'mapsUrl' | 'geo' | 'social' | 'seo'
>

type ClubInput = {
  site: ClubSite
  /** Sloty platné dnes (`getActiveSlots`). */
  slots: readonly Slot[]
  /** Absolútna URL fotky klubu (`site.seo.ogImage`). */
  image?: string | null
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

/** Len vyplnené sociálne siete. */
export const sameAs = (social: ClubSite['social']): string[] =>
  [social?.instagram, social?.facebook, social?.youtube]
    .map((url) => url?.trim())
    .filter((url): url is string => Boolean(url))

/**
 * Klub (`ExerciseGym` = posilňovňa/športové centrum, podtyp `SportsActivityLocation` →
 * `LocalBusiness`): adresa, kontakt, `geo` len pri vyplnených súradniciach, hodiny z rozvrhu.
 */
export const clubJsonLd = ({ site, slots, image }: ClubInput) => {
  const { address, geo } = site
  const links = sameAs(site.social)
  const hours = openingHours(slots)
  return {
    '@context': CONTEXT,
    '@type': CLUB_TYPE,
    '@id': clubId(),
    name: SITE_NAME,
    legalName: site.legalName,
    url: `${siteUrl()}/`,
    logo: absoluteUrl(LOGO_PATH),
    ...(image && { image }),
    description: realText(site.seo.description),
    telephone: site.phone.tel,
    email: site.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: address.street,
      postalCode: address.zip,
      addressLocality: address.city,
      addressCountry: SEO.country,
    },
    areaServed: { '@type': 'City', name: address.city },
    ...(isNumber(geo?.lat) &&
      isNumber(geo?.lng) && {
        geo: { '@type': 'GeoCoordinates', latitude: geo.lat, longitude: geo.lng },
      }),
    ...(firstText(site.mapsUrl) && { hasMap: firstText(site.mapsUrl) }),
    ...(links.length > 0 && { sameAs: links }),
    ...(hours.length > 0 && { openingHoursSpecification: hours }),
  }
}

/** Web: názov značky, jazyk a vydavateľ = klub. */
export const websiteJsonLd = () => ({
  '@context': CONTEXT,
  '@type': 'WebSite',
  '@id': websiteId(),
  url: `${siteUrl()}/`,
  name: SITE_NAME,
  inLanguage: 'sk-SK',
  publisher: { '@id': clubId() },
})

/** Web a klub v jednom bloku (frontend layout, každá stránka). */
export const siteGraphJsonLd = (club: ClubInput) => {
  const { '@context': _club, ...clubNode } = clubJsonLd(club)
  const { '@context': _web, ...webNode } = websiteJsonLd()
  return { '@context': CONTEXT, '@graph': [webNode, clubNode] }
}

export type Crumb = { name: string; path: string }

/** Navigačná cesta podstránky (`Gym Starter / Blog / …`), posledná položka = aktuálna stránka. */
export const breadcrumbJsonLd = (crumbs: readonly Crumb[]) => ({
  '@context': CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((crumb, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: crumb.name,
    item: absoluteUrl(crumb.path),
  })),
})

export type FaqEntry = { q: string; a: string }

/** Časté otázky (`/treningy`); otázky so zástupným miestom vynechá, bez otázok `null`. */
export const faqJsonLd = (items: readonly FaqEntry[]) => {
  const entries = items
    .map(({ q, a }) => ({ q: realText(q), a: realText(a) }))
    .filter((e): e is { q: string; a: string } => Boolean(e.q && e.a))
  if (!entries.length) return null
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: entries.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}

type ArticleInput = {
  post: Pick<Post, 'title' | 'slug' | 'excerpt' | 'publishedAt' | 'updatedAt' | 'author' | 'seo'>
  site: Pick<Site, 'seo'>
  url: string
  /** Absolútne URL obrázkov (cover, OG). */
  images: string[]
}

/** Článok `/blog/[slug]`: `BlogPosting` s autorom (meno z CMS, inak klub) a vydavateľom. */
export const articleJsonLd = ({ post, site, url, images }: ArticleInput) => {
  // Vydavateľ = klub: rovnaké `@id`, typ aj logo ako uzol v grafe layoutu (bez rozporu pri
  // zlúčení podľa `@id`); meno a logo aj tu, nech je blok zrozumiteľný aj samostatne.
  const publisher = {
    '@type': CLUB_TYPE,
    '@id': clubId(),
    name: SITE_NAME,
    logo: absoluteUrl(LOGO_PATH),
  }
  const author = realText(post.author)
  return {
    '@context': CONTEXT,
    '@type': 'BlogPosting',
    '@id': `${url}#clanok`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
    headline: post.title,
    description: realText(post.seo?.description, post.excerpt, site.seo.description),
    inLanguage: 'sk-SK',
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    ...(images.length > 0 && { image: images }),
    author: author ? { '@type': 'Person', name: author } : publisher,
    publisher,
  }
}

/** JSON do `<script type="application/ld+json">`: `<` escapované, aby text nezavrel tag. */
export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, '\\u003c')
