/**
 * OG obrázky jednotlivých stránok: titulok, thajský dekor a fotka podľa stránky.
 * Fotka: `seo.ogImage` stránky → fotka stránky (hero, cover) → `site.seo.ogImage`.
 * Používajú ich `opengraph-image.tsx` aj `twitter-image.tsx` v segmentoch.
 */
import { notFound } from 'next/navigation'

import type { Media } from '@/payload-types'

import { NAV, POST_CATEGORY_LABELS } from './copy'
import { type OgCard, renderOgImage } from './ogImage'
import { headerOf } from './pages'
import { getBlogPage, getGlobal, getPage, getPost, getSite } from './queries'
import { mediaOf } from './seo'

type Candidate =
  | { image?: number | Media | null; position?: string | null; caption?: string | null }
  | number
  | Media
  | null
  | undefined

const isImage = (media: Media | null): media is Media =>
  Boolean(media && (!media.mimeType || media.mimeType.startsWith('image/')))

/** Prvá fotka (nie video) z kandidátov; `imageRef` prenesie výrez aj popisku. */
export const pickPhoto = (...candidates: Candidate[]): OgCard['photo'] => {
  for (const candidate of candidates) {
    const media = mediaOf(candidate)
    if (!isImage(media)) continue
    const ref =
      candidate && typeof candidate === 'object' && 'image' in candidate ? candidate : null
    return {
      media,
      position: ref?.position ?? null,
      caption: ref?.caption?.trim() || media.caption?.trim() || null,
    }
  }
  return null
}

const clubKicker = (city: string) => `${NAV.logoAlt} · ${city}`

export const homeOg = async () => {
  const [site, home] = await Promise.all([getSite(), getGlobal('home')])
  return renderOgImage({
    title: home.hero.title,
    kicker: clubKicker(site.address.city),
    thai: home.hero.thai,
    photo: pickPhoto(home.seo?.ogImage, home.hero.sideLeft, home.hero.poster, site.seo.ogImage),
  })
}

export const trainingsOg = async () => {
  const [site, page] = await Promise.all([getSite(), getGlobal('trainings-page')])
  return renderOgImage({
    title: page.hero.title,
    kicker: clubKicker(site.address.city),
    thai: page.hero.thai,
    photo: pickPhoto(page.seo?.ogImage, page.hero.image, site.seo.ogImage),
  })
}

export const firstTrainingOg = async () => {
  const [site, page] = await Promise.all([getSite(), getGlobal('first-training')])
  return renderOgImage({
    title: page.title,
    kicker: clubKicker(site.address.city),
    thai: page.thai,
    photo: pickPhoto(page.seo?.ogImage, page.image, site.seo.ogImage),
  })
}

export const blogOg = async () => {
  const { site, page, featured } = await getBlogPage()
  return renderOgImage({
    title: page.hero.title,
    kicker: clubKicker(site.address.city),
    thai: page.hero.thai,
    photo: pickPhoto(page.seo?.ogImage, featured?.cover, site.seo.ogImage),
  })
}

export const articleOg = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params
  const data = await getPost(slug)
  if (!data) notFound()
  const { post, site, blogPage } = data
  return renderOgImage({
    title: post.title,
    kicker: `${blogPage.hero.crumb} · ${POST_CATEGORY_LABELS[post.category]}`,
    thai: blogPage.hero.thai,
    photo: pickPhoto(post.seo?.ogImage, post.cover, site.seo.ogImage),
  })
}

/** Landing stránka: nadpis a fotka z hlavičky, inak názov stránky a fotka webu. */
export const landingOg = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params
  const data = await getPage(slug)
  if (!data) notFound()
  const { page, site } = data
  const header = headerOf(page)
  return renderOgImage({
    title: header?.title ?? page.title,
    kicker: clubKicker(site.address.city),
    thai: header?.thai,
    photo: pickPhoto(page.seo?.ogImage, header?.image, site.seo.ogImage),
  })
}
