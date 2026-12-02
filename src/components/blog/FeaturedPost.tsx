import Link from 'next/link'
import React from 'react'

import { Section } from '@/components/layout/Section'
import { Img } from '@/components/ui/Img'
import { Tag } from '@/components/ui/Tag'
import { BLOG, POST_CATEGORY_LABELS } from '@/lib/copy'
import { postDateLabel } from '@/lib/format'
import { readingTime } from '@/lib/readingTime'
import type { Post } from '@/payload-types'

import { postHref } from './PostCard'

/** Hlavný článok `.blog-feat`. Výber robí `getBlogPage`. */
export function FeaturedPost({ post, linkLabel }: { post: Post; linkLabel: string }) {
  return (
    <Section glow="r" className="wrap blog-feat-sec" aria-label={BLOG.featuredLabel}>
      <Link className="blog-feat" href={postHref(post.slug)}>
        <div className="pic">
          <Img image={post.cover} anim="develop" sizes="(max-width: 760px) 100vw, 58vw" preload />
        </div>
        <div className="blog-feat-txt">
          <div className="post-meta">
            <Tag hot>{POST_CATEGORY_LABELS[post.category]}</Tag>
            <span className="m">{postDateLabel(post)}</span>
            <span className="m">{readingTime(post)}</span>
          </div>
          <h2 className="d fs-blog-feat">{post.title}</h2>
          <p className="blog-feat-excerpt">{post.excerpt}</p>
          <span className="lnk m blog-feat-more">{linkLabel}</span>
        </div>
      </Link>
    </Section>
  )
}
