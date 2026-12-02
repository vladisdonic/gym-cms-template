import type { MetadataRoute } from 'next'

import { landingPath } from '@/lib/pages'
import { getPayloadClient } from '@/lib/payload'
import { getGlobal } from '@/lib/queries'
import { absoluteUrl, latest } from '@/lib/seo'

/**
 * `/sitemap.xml`: verejné stránky a publikované články s `lastModified`.
 * Uloženie v CMS prevaliduje web hookom; hodinová revalidácia je poistka pre sitemap
 * mimo frontend layoutu.
 */
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayloadClient()
  const [site, home, trainingsPage, pricing, firstTraining, blogPage, posts, lastSlot, pages] =
    await Promise.all([
      getGlobal('site'),
      getGlobal('home'),
      getGlobal('trainings-page'),
      getGlobal('pricing'),
      getGlobal('first-training'),
      getGlobal('blog-page'),
      payload.find({
        collection: 'posts',
        depth: 0,
        pagination: false,
        sort: '-publishedAt',
        where: { _status: { equals: 'published' } },
        select: { slug: true, updatedAt: true },
      }),
      payload.find({
        collection: 'schedule-slots',
        depth: 0,
        limit: 1,
        sort: '-updatedAt',
        select: { updatedAt: true },
      }),
      // Landing stránky; rezervované slugy admin nepovolí.
      payload.find({
        collection: 'pages',
        depth: 0,
        pagination: false,
        sort: 'slug',
        where: { _status: { equals: 'published' } },
        select: { slug: true, updatedAt: true },
      }),
    ])
  const schedule = lastSlot.docs[0]?.updatedAt

  return [
    { url: absoluteUrl('/'), lastModified: latest(home.updatedAt, site.updatedAt, schedule) },
    {
      url: absoluteUrl('/treningy'),
      lastModified: latest(trainingsPage.updatedAt, pricing.updatedAt, schedule),
    },
    {
      url: absoluteUrl('/prvy-trening'),
      lastModified: latest(firstTraining.updatedAt, schedule),
    },
    {
      url: absoluteUrl('/blog'),
      lastModified: latest(blogPage.updatedAt, ...posts.docs.map((p) => p.updatedAt)),
    },
    ...posts.docs.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: latest(post.updatedAt),
    })),
    ...pages.docs.map((page) => ({
      url: absoluteUrl(landingPath(page.slug)),
      lastModified: latest(page.updatedAt, site.updatedAt),
    })),
  ]
}
