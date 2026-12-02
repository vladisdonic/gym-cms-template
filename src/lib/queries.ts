/**
 * Typované fetchery pre stránky (Local API, SSG). Každá stránka volá jeden fetcher
 * a dostane všetko, čo potrebuje. Výpočty nad rozvrhom sú v `schedule.ts`.
 */
import type { GlobalSlug, Where } from 'payload'
import { cache } from 'react'

import type { Post } from '@/payload-types'

import { getPayloadClient } from './payload'
import { closureDays, type Slot, toSlots } from './schedule'

/** Uploady v globals a imageRef sú o úroveň nižšie → depth 1; články s blokmi depth 2. */
const DEPTH = 1

export const getGlobal = async <S extends GlobalSlug>(slug: S) => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug, depth: DEPTH })
}

/**
 * Nastavenia webu; `React.cache` = jeden dotaz na požiadavku, aj keď ich číta metadáta,
 * layout aj stránka (dynamická 404 pri skenovaní starých WordPress URL robotmi).
 */
export const getSite = cache(() => getGlobal('site'))

/** Celý rozvrh (všetky platnosti); filtrovanie podľa dňa robí `getActiveSlots` aj v klientovi. */
export const getSchedule = async (): Promise<Slot[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'schedule-slots',
    depth: 1,
    pagination: false,
    sort: ['weekday', 'time'],
  })
  return toSlots(docs)
}

export const getTrainings = async ({ onlyGroups = false } = {}) => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'trainings',
    depth: 0,
    pagination: false,
    sort: 'order',
    where: onlyGroups ? { showInGroups: { equals: true } } : undefined,
  })
  return docs
}

// ---------------------------------------------------------------------------
// Stránky
// ---------------------------------------------------------------------------

/** Úvodná stránka `/`. */
export const getHomePage = async () => {
  const payload = await getPayloadClient()
  const [
    site,
    home,
    clubRules,
    tournament,
    quiz,
    citySupport,
    directions,
    trainers,
    fighters,
    timeline,
    slots,
  ] = await Promise.all([
    getSite(),
    getGlobal('home'),
    getGlobal('club-rules'),
    getGlobal('tournament'),
    getGlobal('quiz'),
    getGlobal('city-support'),
    getGlobal('directions'),
    payload
      .find({ collection: 'trainers', depth: DEPTH, pagination: false, sort: 'order' })
      .then((r) => r.docs),
    payload
      .find({
        collection: 'fighters',
        depth: DEPTH,
        pagination: false,
        sort: 'order',
        where: { active: { equals: true } },
      })
      .then((r) => r.docs),
    payload
      .find({ collection: 'timeline-entries', depth: DEPTH, pagination: false, sort: 'order' })
      .then((r) => r.docs),
    getSchedule(),
  ])
  return {
    site,
    home,
    clubRules,
    tournament,
    quiz,
    citySupport,
    directions,
    trainers,
    fighters,
    timeline,
    slots,
  }
}

/** `/treningy`. */
export const getTrainingsPage = async () => {
  const [site, page, pricing, trainings, slots] = await Promise.all([
    getSite(),
    getGlobal('trainings-page'),
    getGlobal('pricing'),
    getTrainings({ onlyGroups: true }),
    getSchedule(),
  ])
  return { site, page, pricing, trainings, slots, closures: closureDays(page.closures) }
}

/** `/prvy-trening` (aj `kalendar.ics`). Sviatky sú v `trainings-page.closures`. */
export const getFirstTrainingPage = async () => {
  const [site, page, trainingsPage, slots] = await Promise.all([
    getSite(),
    getGlobal('first-training'),
    getGlobal('trainings-page'),
    getSchedule(),
  ])
  return { site, page, slots, closures: closureDays(trainingsPage.closures) }
}

const publishedOnly = (draft: boolean): Where | undefined =>
  draft ? undefined : { _status: { equals: 'published' } }

const and = (...wheres: Array<Where | undefined>): Where => ({
  and: wheres.filter((w): w is Where => Boolean(w)),
})

/** `/blog`: hlavný článok (výber v Stránke Blog → najnovší `featured` → najnovší) a ostatné. */
export const getBlogPage = async () => {
  const payload = await getPayloadClient()
  const [site, page, { docs: posts }] = await Promise.all([
    getSite(),
    getGlobal('blog-page'),
    payload.find({
      collection: 'posts',
      depth: DEPTH,
      pagination: false,
      sort: '-publishedAt',
      where: publishedOnly(false),
    }),
  ])
  const picked = typeof page.featuredPost === 'object' ? page.featuredPost : null
  const featured =
    posts.find((p) => p.id === picked?.id) ?? posts.find((p) => p.featured) ?? posts[0] ?? null
  return { site, page, featured, posts: posts.filter((p) => p.id !== featured?.id) }
}

/** Slugy publikovaných článkov alebo stránok (`generateStaticParams`). */
const publishedSlugs = async (collection: 'posts' | 'pages'): Promise<string[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection,
    depth: 0,
    pagination: false,
    where: publishedOnly(false),
    select: { slug: true },
  })
  return docs.map((d) => d.slug).filter(Boolean)
}

export const getPostSlugs = () => publishedSlugs('posts')

const RELATED_COUNT = 3

type NavPost = Pick<Post, 'id' | 'title' | 'slug'>

/**
 * `/blog/[slug]`: článok, predchádzajúci (starší) a ďalší (novší) podľa dátumu
 * a 3 súvisiace (najprv z rovnakej kategórie). `draft: true` pre náhľad konceptu.
 */
export const getPost = async (slug: string, { draft = false } = {}) => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'posts',
    depth: 2,
    limit: 1,
    draft,
    where: and({ slug: { equals: slug } }, publishedOnly(draft)),
  })
  const post = docs[0]
  if (!post) return null

  const nav = (direction: 'prev' | 'next') =>
    payload
      .find({
        collection: 'posts',
        depth: 0,
        limit: 1,
        sort: direction === 'prev' ? '-publishedAt' : 'publishedAt',
        where: and(
          {
            publishedAt:
              direction === 'prev'
                ? { less_than: post.publishedAt }
                : { greater_than: post.publishedAt },
          },
          publishedOnly(false),
        ),
        select: { title: true, slug: true },
      })
      .then((r) => (r.docs[0] as NavPost | undefined) ?? null)

  const [site, blogPage, prev, next, related] = await Promise.all([
    getSite(),
    getGlobal('blog-page'),
    nav('prev'),
    nav('next'),
    // rovnaká kategória najprv, doplnené najnovšími ostatnými
    payload
      .find({
        collection: 'posts',
        depth: DEPTH,
        limit: RELATED_COUNT * 2,
        sort: '-publishedAt',
        where: and({ id: { not_equals: post.id } }, publishedOnly(false)),
      })
      .then((r) =>
        [
          ...r.docs.filter((p) => p.category === post.category),
          ...r.docs.filter((p) => p.category !== post.category),
        ].slice(0, RELATED_COUNT),
      ),
  ])
  return { site, blogPage, post, prev, next, related }
}

// ---------------------------------------------------------------------------
// Landing stránky z blokov
// ---------------------------------------------------------------------------

export const getPageSlugs = () => publishedSlugs('pages')

/**
 * `/[slug]`: stránka a Nastavenia webu. Depth 2: obrázky v blokoch aj slug odkazovaných stránok
 * a článkov (tlačidlá, odkazy v texte). Z článkov stačí slug (`populate`; stránky majú
 * `defaultPopulate`). `cache` zdieľa výsledok medzi `generateMetadata` a stránkou.
 */
export const getPage = cache(async (slug: string, draft: boolean = false) => {
  const payload = await getPayloadClient()
  const [{ docs }, site] = await Promise.all([
    payload.find({
      collection: 'pages',
      depth: 2,
      limit: 1,
      draft,
      where: and({ slug: { equals: slug } }, publishedOnly(draft)),
      populate: { posts: { slug: true } },
    }),
    getSite(),
  ])
  const page = docs[0]
  return page ? { site, page } : null
})

export type HomePageData = Awaited<ReturnType<typeof getHomePage>>
export type TrainingsPageData = Awaited<ReturnType<typeof getTrainingsPage>>
export type FirstTrainingPageData = Awaited<ReturnType<typeof getFirstTrainingPage>>
export type BlogPageData = Awaited<ReturnType<typeof getBlogPage>>
export type PostPageData = NonNullable<Awaited<ReturnType<typeof getPost>>>
