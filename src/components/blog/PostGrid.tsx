'use client'

import React, { useState } from 'react'

import { Section } from '@/components/layout/Section'
import { Opt } from '@/components/ui/Opt'
import { BLOG, POST_CATEGORY_LABELS, type PostCategory } from '@/lib/copy'
import { plural } from '@/lib/schedule'

import { type CardPost, PostCard } from './PostCard'

export type PostFilter = 'all' | PostCategory

/** Filtre v poradí návrhu: Všetko, Zápasy, Turnaj, Tréning, Klub. */
export const POST_FILTERS: Array<{ id: PostFilter; label: string }> = [
  { id: 'all', label: BLOG.allLabel },
  ...(Object.entries(POST_CATEGORY_LABELS) as Array<[PostCategory, string]>).map(([id, label]) => ({
    id,
    label,
  })),
]

export const matchesFilter = (post: Pick<CardPost, 'category'>, filter: PostFilter) =>
  filter === 'all' || post.category === filter

const ARTICLES = (n: number) => `${n} ${plural(n, BLOG.articleForms)}`

/**
 * „Všetky články“. SSR vyrenderuje všetky karty; filter len skryje
 * nevybrané (`.post.is-hidden` = display: none), takže bez JS je zoznam celý.
 */
export function PostGrid({
  title,
  emptyText,
  posts,
}: {
  title: string
  emptyText: string
  posts: CardPost[]
}) {
  const [filter, setFilter] = useState<PostFilter>('all')
  const [touched, setTouched] = useState(false)
  const visible = posts.filter((p) => matchesFilter(p, filter)).length

  return (
    <Section glow="r" className="wrap blog-all" aria-labelledby="h-vsetko">
      <div className="tt-bar blog-all-bar">
        <h2 className="d fs-d44" id="h-vsetko">
          {title}
        </h2>
        <div className="tt-filters" role="group" aria-label={BLOG.filtersLabel}>
          {POST_FILTERS.map((f) => (
            <Opt
              key={f.id}
              on={filter === f.id}
              onClick={() => {
                setFilter(f.id)
                setTouched(true)
              }}
            >
              {f.label}
            </Opt>
          ))}
        </div>
      </div>
      <div className="posts">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} hidden={!matchesFilter(p, filter)} />
        ))}
      </div>
      {visible === 0 && <p className="posts-empty">{emptyText}</p>}
      <p className="sr-only" aria-live="polite">
        {touched && visible > 0 ? ARTICLES(visible) : ''}
      </p>
    </Section>
  )
}
