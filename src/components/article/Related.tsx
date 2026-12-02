import React from 'react'

import { PostCard, toCardPost } from '@/components/blog/PostCard'
import { Section } from '@/components/layout/Section'
import { Lnk } from '@/components/ui/Lnk'
import { ARTICLE } from '@/lib/copy'
import type { BlogPage, Post } from '@/payload-types'

type Props = {
  category: Post['category']
  related: Post[]
  headings: BlogPage['relatedHeadings']
}

/**
 * „Ďalšie zo zápasov“: 3 články, najprv z rovnakej kategórie
 * (`getPost`), nadpis podľa kategórie z `blog-page.relatedHeadings`.
 */
export function Related({ category, related, headings }: Props) {
  if (!related.length) return null
  return (
    <Section glow="l" className="wrap art-related" aria-labelledby="h-dalsie">
      <div className="tt-bar art-related-bar">
        <h2 className="d fs-d44" id="h-dalsie">
          {headings[category]}
        </h2>
        <Lnk href="/blog" mono>
          {ARTICLE.relatedAll}
        </Lnk>
      </div>
      <div className="posts">
        {related.map((p) => (
          <PostCard key={p.id} post={toCardPost(p)} variant="related" />
        ))}
      </div>
    </Section>
  )
}
