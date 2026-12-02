import Link from 'next/link'
import React from 'react'

import { Section } from '@/components/layout/Section'
import { ARTICLE } from '@/lib/copy'
import { articlePath } from '@/lib/preview'
import type { Post } from '@/payload-types'

type NavPost = Pick<Post, 'title' | 'slug'> | null

/**
 * Predchádzajúci (starší) a ďalší (novší) článok `.art-nav`.
 * Ďalší je vždy v pravom stĺpci (`.art-nav-next` má `grid-column: 2`).
 */
export function ArticleNav({ prev, next }: { prev: NavPost; next: NavPost }) {
  if (!prev && !next) return null
  return (
    <Section glow="r" className="wrap art-nav-sec" aria-label={ARTICLE.navSectionLabel}>
      <nav className="art-nav" aria-label={ARTICLE.nav.label}>
        {prev && (
          <Link className="art-nav-prev" href={articlePath(prev.slug)} rel="prev">
            <span className="m">{ARTICLE.nav.prev}</span>
            <span className="d fs-d34">{prev.title}</span>
          </Link>
        )}
        {next && (
          <Link className="art-nav-next" href={articlePath(next.slug)} rel="next">
            <span className="m">{ARTICLE.nav.next}</span>
            <span className="d fs-d34">{next.title}</span>
          </Link>
        )}
      </nav>
    </Section>
  )
}
