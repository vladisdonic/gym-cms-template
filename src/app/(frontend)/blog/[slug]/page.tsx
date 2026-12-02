import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import React, { cache } from 'react'

import { ArticleHead } from '@/components/article/ArticleHead'
import { ArticleNav } from '@/components/article/ArticleNav'
import { Aside } from '@/components/article/Aside'
import { Cover } from '@/components/article/Cover'
import { PreviewBar } from '@/components/layout/PreviewBar'
import { Prose } from '@/components/article/Prose'
import { Related } from '@/components/article/Related'
import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { Section } from '@/components/layout/Section'
import { JsonLd } from '@/components/seo/JsonLd'
import { Btn, CtaBand } from '@/components/ui'
import { articleDates, articleUrl, facebookShareUrl } from '@/lib/article'
import { ARTICLE, BLOG, NOT_FOUND } from '@/lib/copy'
import { docFields, globalFields, within } from '@/lib/fieldFocus'
import { articleJsonLd, breadcrumbJsonLd } from '@/lib/jsonld'
import { articlePath, exitPreviewHref } from '@/lib/preview'
import { getPost, getPostSlugs, getSite } from '@/lib/queries'
import { mediaOf, mediaUrl, notFoundMetadata, pageMetadata, realText } from '@/lib/seo'
import '@/styles/subpage.css'
import '@/styles/blog.css'
import '@/styles/article.css'

type Params = { params: Promise<{ slug: string }> }

/**
 * Publikované články sa vygenerujú pri builde; nový článok z CMS sa vyrenderuje pri prvej
 * návšteve a ďalej ide z cache (revalidáciu robí hook `revalidateSite`) — bez redeployu.
 */
export const generateStaticParams = async () => (await getPostSlugs()).map((slug) => ({ slug }))
export const dynamicParams = true

/** Koncept vidno len v `draftMode` — zapína ho `/next/preview` prihlásenému do adminu. */
const load = cache(async (slug: string) => {
  const { isEnabled: draft } = await draftMode()
  return { draft, data: await getPost(slug, { draft }) }
})

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const { draft, data } = await load(slug)
  if (!data) return notFoundMetadata(await getSite(), NOT_FOUND.eyebrow, NOT_FOUND.text)
  const { post, site } = data
  const author = realText(post.author)
  return pageMetadata({
    site,
    seo: post.seo,
    path: articlePath(post.slug),
    name: post.title,
    description: post.excerpt,
    noindex: draft,
    article: {
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: author ? [author] : undefined,
    },
  })
}

/** `/blog/[slug]`. Glow sekcií podľa 3.4: hlavička, text, ďalší/predch., CTA vpravo. */
export default async function ArticlePage({ params }: Params) {
  const { slug } = await params
  const { draft, data } = await load(slug)
  if (!data) notFound()
  const { site, blogPage, post, prev, next, related } = data
  const url = articleUrl(post.slug)
  const cta = blogPage.articleCta
  const cover = mediaUrl(mediaOf(post.cover))
  const [f, blogFields] = await Promise.all([
    docFields('posts', post.id),
    globalFields('blog-page'),
  ])

  // Obnovenie po uložení a klik na text (DraftPreview) vkladá v draftMode layout.
  return (
    <>
      {draft && <PreviewBar exitHref={exitPreviewHref(post.slug)} />}
      {!draft && (
        <>
          <JsonLd data={articleJsonLd({ post, site, url, images: cover ? [cover] : [] })} />
          <JsonLd
            data={breadcrumbJsonLd([
              { name: BLOG.crumbHome, path: '/' },
              { name: blogPage.hero.crumb, path: '/blog' },
              { name: post.title, path: articlePath(post.slug) },
            ])}
          />
        </>
      )}
      <Nav site={site} current="clanok" />
      <main id="obsah">
        <ArticleHead post={post} blogCrumb={blogPage.hero.crumb} field={f} />
        <Cover cover={post.cover} />
        <Section glow="r" className="wrap art-text" aria-label={ARTICLE.textLabel}>
          <div className="art">
            <Aside
              event={post.event}
              date={articleDates(post).short}
              author={post.author}
              url={url}
              facebookHref={facebookShareUrl(url)}
              fields={{
                event: f('event'),
                date: f(post.dateLabel?.trim() ? 'dateLabel' : 'publishedAt'),
                author: f('author'),
              }}
            />
            <Prose post={post} field={f} />
          </div>
        </Section>
        <ArticleNav prev={prev} next={next} />
        <Related category={post.category} related={related} headings={blogPage.relatedHeadings} />
        <Section glow="r" className="art-cta" aria-label={ARTICLE.ctaLabel}>
          <div className="wrap">
            <CtaBand
              kicker={cta.kicker}
              title={cta.title}
              titleClass="fs-art-cta"
              field={within(blogFields, 'articleCta')}
            >
              <Btn href="/prvy-trening" solid arrow="→">
                {cta.primaryLabel}
              </Btn>
              <Btn href="/treningy">{cta.secondaryLabel}</Btn>
            </CtaBand>
          </div>
        </Section>
      </main>
      <Footer site={site} glow="l" />
    </>
  )
}
