import React from 'react'

import type { PullQuoteBlock } from '@/payload-types'

/**
 * Citát `.pull`. Úvodzovky „…“ aj pomlčka pred menom sú súčasťou
 * textu v CMS. Autor je `span.m` (mint) ako v návrhu, obalený v `<figcaption>`.
 */
export function PullQuote({ quote, cite }: Pick<PullQuoteBlock, 'quote' | 'cite'>) {
  const author = cite?.trim()
  return (
    <figure className="pull">
      <blockquote>{quote}</blockquote>
      {author && (
        <figcaption>
          <span className="m">{author}</span>
        </figcaption>
      )}
    </figure>
  )
}
