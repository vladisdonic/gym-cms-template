import Link from 'next/link'
import React from 'react'

import { Section } from '@/components/layout/Section'
import { Tag } from '@/components/ui/Tag'
import { articleDates } from '@/lib/article'
import { ARTICLE, BLOG, POST_CATEGORY_LABELS } from '@/lib/copy'
import { readingTime } from '@/lib/readingTime'
import type { FieldFn } from '@/lib/fieldFocus'
import type { Post } from '@/payload-types'

type Props = {
  post: Post
  /** Text odkazu na blog v crumbe (`blog-page.hero.crumb`, „Blog“). */
  blogCrumb: string
  /** `data-field` článku v náhľade z adminu (A5). */
  field?: FieldFn
}

/** Hlavička `.art-head`: crumb, H1, kategória, dátum, miesto, čas čítania. */
export function ArticleHead({ post, blogCrumb, field }: Props) {
  const category = POST_CATEGORY_LABELS[post.category]
  const location = post.location?.trim()
  return (
    <Section glow="r" className="wrap art-head-sec" aria-label={ARTICLE.headLabel}>
      <div className="art-head">
        <p className="m crumb">
          <Link href="/">{BLOG.crumbHome}</Link> / <Link href="/blog">{blogCrumb}</Link> /{' '}
          {category}
        </p>
        <h1 className="d fs-h1-article" {...field?.('title')}>
          {post.title}
        </h1>
        <div className="post-meta">
          <Tag hot>{category}</Tag>
          <span className="m">{articleDates(post).long}</span>
          {location && (
            <span className="m" {...field?.('location')}>
              {location}
            </span>
          )}
          <span className="m">{readingTime(post)}</span>
        </div>
      </div>
    </Section>
  )
}
