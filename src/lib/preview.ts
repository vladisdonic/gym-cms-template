/**
 * Náhľad konceptov článkov a landing stránok. Bez závislostí na Payloade —
 * importujú ho aj konfigurácie kolekcií (tlačidlo „Náhľad“ v adminovi).
 */
import { isReservedSlug, landingPath, SLUG_RE } from './pages'

/**
 * Verejná adresa webu bez lomky na konci. Poradie: `NEXT_PUBLIC_SITE_URL` (produkcia na
 * example.com, lokálne), na Verceli bez nej produkčná doména projektu alebo URL deployu
 * (preview), inak localhost.
 */
export const siteUrl = (): string => {
  const env = process.env
  const vercelHost =
    env.VERCEL_ENV === 'production'
      ? env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL
      : env.VERCEL_BRANCH_URL || env.VERCEL_URL
  const url =
    env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : 'http://localhost:3000')
  return url.replace(/\/+$/, '')
}

export const articlePath = (slug: string) => `/blog/${slug}`

export const PREVIEW_ROUTE = '/next/preview'
export const EXIT_PREVIEW_ROUTE = '/next/exit-preview'

/**
 * Druhy dokumentov s náhľadom podľa slugu: query parameter a verejná cesta. Landing stránka
 * s rezervovaným slugom nemá cieľ (statická routa alebo 301 by ju prekryli).
 */
const PREVIEW_KINDS = {
  post: { param: 'slug', path: articlePath, allowed: (_slug: string) => true },
  landing: {
    param: 'landing',
    path: landingPath,
    allowed: (slug: string) => !isReservedSlug(slug),
  },
} as const

export type PreviewKind = keyof typeof PREVIEW_KINDS

/** Druh a surový slug z query náhľadu: `?landing=<slug>`, inak `?slug=<článok>`. */
export const previewSlugParam = (params: URLSearchParams) => {
  const kind: PreviewKind = params.has(PREVIEW_KINDS.landing.param) ? 'landing' : 'post'
  return { kind, slug: params.get(PREVIEW_KINDS[kind].param) }
}

/** Platný slug z query parametra alebo dát dokumentu, inak null. */
export const cleanSlug = (slug: unknown): string | null => {
  const value = typeof slug === 'string' ? slug.trim() : ''
  return value && value.length <= 200 && SLUG_RE.test(value) ? value : null
}

/**
 * Cieľ presmerovania náhľadu: vždy cesta poskladaná z overeného slugu (`/blog/<slug>`,
 * `/<slug>`), nikdy adresa z parametra (open redirect).
 */
export const previewTarget = (slug: unknown, kind: PreviewKind = 'post'): string | null => {
  const value = cleanSlug(slug)
  const k = PREVIEW_KINDS[kind]
  return value && k.allowed(value) ? k.path(value) : null
}

const withSlug = (route: string, slug: string, kind: PreviewKind) =>
  `${route}?${PREVIEW_KINDS[kind].param}=${encodeURIComponent(slug)}`

/**
 * Relatívna cesta náhľadu pre živý náhľad v adminovi. Iframe beží na tej istej doméne ako
 * admin, takže nezávisí od `siteUrl()` (v prehliadači adminu nie sú premenné Vercelu); bez
 * slugu (nový koncept) null.
 */
export const previewPath = (slug: unknown, kind: PreviewKind = 'post'): string | null => {
  // Rovnaké pravidlá ako cieľ (`previewTarget`): rezervovaný slug konceptu nemá náhľad.
  const value = cleanSlug(slug)
  return value && previewTarget(value, kind) ? withSlug(PREVIEW_ROUTE, value, kind) : null
}

/** URL tlačidla „Náhľad“ v adminovi (`admin.preview`); bez slugu tlačidlo nič neotvorí. */
export const previewUrl = (slug: unknown, kind: PreviewKind = 'post'): string | null => {
  const path = previewPath(slug, kind)
  return path ? `${siteUrl()}${path}` : null
}

/** Odkaz „Ukončiť náhľad“ (relatívny, zostane na tej istej doméne). */
export const exitPreviewHref = (slug: string, kind: PreviewKind = 'post') =>
  withSlug(EXIT_PREVIEW_ROUTE, slug, kind)

/**
 * Stránka webu, na ktorej sa global zobrazuje (živý náhľad stránok, A4). Nastavenia webu
 * (`site`) sú na každej stránke, náhľad ich ukáže na úvode.
 */
export const PAGE_PREVIEW_PATHS = {
  site: '/',
  home: '/',
  'club-rules': '/',
  tournament: '/',
  quiz: '/',
  'city-support': '/',
  directions: '/',
  'trainings-page': '/treningy',
  pricing: '/treningy',
  'first-training': '/prvy-trening',
  'blog-page': '/blog',
} as const

export type PreviewPage = keyof typeof PAGE_PREVIEW_PATHS

export const PREVIEW_PAGES = Object.keys(PAGE_PREVIEW_PATHS) as PreviewPage[]

const isPreviewPage = (page: unknown): page is PreviewPage =>
  typeof page === 'string' && Object.hasOwn(PAGE_PREVIEW_PATHS, page)

/** Cieľ presmerovania náhľadu stránky: len cesta z mapy, nikdy adresa z parametra. */
export const pagePreviewTarget = (page: string | null | undefined): string | null =>
  isPreviewPage(page) ? PAGE_PREVIEW_PATHS[page] : null

/** Relatívna cesta živého náhľadu stránky (`/next/preview?page=<global>`). */
export const pagePreviewPath = (page: unknown): string | null =>
  isPreviewPage(page) ? `${PREVIEW_ROUTE}?page=${encodeURIComponent(page)}` : null

/**
 * URL živého náhľadu v adminovi (options `livePreview.url` kitu): článok a landing stránka
 * podľa slugu, global podľa stránky, na ktorej je. Relatívna, iframe beží na doméne adminu.
 */
export const livePreviewPath = ({
  collection,
  global,
  data,
}: {
  collection?: string
  global?: string
  data: Record<string, unknown>
}): string | null => {
  if (collection === 'posts') return previewPath(data.slug)
  if (collection === 'pages') return previewPath(data.slug, 'landing')
  return global ? pagePreviewPath(global) : null
}
