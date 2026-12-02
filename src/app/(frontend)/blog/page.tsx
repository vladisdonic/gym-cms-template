import type { Metadata } from 'next'
import React from 'react'

import { BlogHero } from '@/components/blog/BlogHero'
import { FeaturedPost } from '@/components/blog/FeaturedPost'
import { IgBand } from '@/components/blog/IgBand'
import { toCardPost } from '@/components/blog/PostCard'
import { PostGrid } from '@/components/blog/PostGrid'
import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { JsonLd } from '@/components/seo/JsonLd'
import { BLOG } from '@/lib/copy'
import { globalFields, within } from '@/lib/fieldFocus'
import { breadcrumbJsonLd } from '@/lib/jsonld'
import { getBlogPage, getGlobal, getSite } from '@/lib/queries'
import { pageMetadata } from '@/lib/seo'
import '@/styles/subpage.css'
import '@/styles/blog.css'

export async function generateMetadata(): Promise<Metadata> {
  const [site, page] = await Promise.all([getSite(), getGlobal('blog-page')])
  return pageMetadata({
    site,
    seo: page.seo,
    path: '/blog',
    name: page.hero.title,
    description: page.hero.lede,
  })
}

/**
 * `/blog`. Statická stránka; nový alebo zmenený článok ju prevaliduje hook
 * `revalidateSite` (revalidatePath('/', 'layout')), takže sa objaví bez redeployu.
 * Forest glow vpravo na všetkých sekciách (3.4).
 */
export default async function BlogPage() {
  const [{ site, page, featured, posts }, f] = await Promise.all([
    getBlogPage(),
    globalFields('blog-page'),
  ])
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: BLOG.crumbHome, path: '/' },
          { name: page.hero.crumb, path: '/blog' },
        ])}
      />
      <Nav site={site} current="blog" />
      <main id="obsah">
        <BlogHero hero={page.hero} field={within(f, 'hero')} />
        {featured && <FeaturedPost post={featured} linkLabel={page.featuredLinkLabel} />}
        <PostGrid title={page.allTitle} emptyText={page.emptyText} posts={posts.map(toCardPost)} />
        <IgBand site={site} ig={page.ig} />
      </main>
      <Footer site={site} glow="r" />
    </>
  )
}
