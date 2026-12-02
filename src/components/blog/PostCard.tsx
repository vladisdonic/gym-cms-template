import Link from 'next/link'
import React from 'react'

import { Img } from '@/components/ui/Img'
import { animAttr } from '@/components/ui/anim'
import { BLOG, POST_CATEGORY_LABELS, type PostCategory } from '@/lib/copy'
import { postDateLabel } from '@/lib/format'
import { readingTime } from '@/lib/readingTime'
import { articlePath } from '@/lib/preview'
import type { Post } from '@/payload-types'

/** Dáta karty článku — len to, čo karta zobrazí (do klienta nejde Lexical obsah). */
export type CardPost = {
  id: number
  slug: string
  title: string
  excerpt: string
  category: PostCategory
  /** `dateLabel` z CMS alebo „03. 10. 2026“ */
  date: string
  /** „3 min čítania“ */
  readingTime: string
  cover: Post['cover']
}

export const toCardPost = (post: Post): CardPost => ({
  id: post.id,
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  category: post.category,
  date: postDateLabel(post),
  readingTime: readingTime(post),
  cover: post.cover,
})

/** Adresa článku (rovnaká ako v náhľade a zdieľaní, `lib/preview`). */
export const postHref = articlePath

/**
 * Karta `.post`: fotka so stampom kategórie, meta, titulok, perex.
 * `related` = súvisiace pod článkom: len fotka, titulok 36 px a „Čítať →“.
 */
export function PostCard({
  post,
  hidden,
  variant = 'grid',
}: {
  post: CardPost
  hidden?: boolean
  variant?: 'grid' | 'related'
}) {
  const full = variant === 'grid'
  return (
    <Link
      className={hidden ? 'post is-hidden' : 'post'}
      href={postHref(post.slug)}
      {...animAttr('rise')}
    >
      <div className="pic">
        <Img image={post.cover} anim="develop" sizes="(max-width: 760px) 100vw, 33vw" />
        <span className="stamp m">{POST_CATEGORY_LABELS[post.category]}</span>
      </div>
      {full && (
        <div className="post-meta">
          <span className="m">{post.date}</span>
          <span className="m">{post.readingTime}</span>
        </div>
      )}
      <h3 className={full ? 'd fs-d40' : 'd fs-d36'}>{post.title}</h3>
      {full && <p className="post-excerpt">{post.excerpt}</p>}
      <span className="post-more lnk m">{BLOG.cardMore}</span>
    </Link>
  )
}
