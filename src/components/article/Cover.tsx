import React from 'react'

import { Section } from '@/components/layout/Section'
import { Img } from '@/components/ui/Img'
import { ARTICLE } from '@/lib/copy'
import type { Post } from '@/payload-types'

import { captionOf } from './caption'

/** Úvodná fotka `.art-cover`: 21 : 9, na mobile 4 : 3, popiska. */
export function Cover({ cover }: { cover: Post['cover'] }) {
  const caption = captionOf(cover)
  return (
    <Section glow="l" className="art-cover-sec" aria-label={ARTICLE.coverLabel}>
      <figure className="wrap art-cover">
        <Img image={cover} anim="develop" sizes="(max-width: 1360px) 100vw, 1280px" preload />
        {caption && <figcaption className="m">{caption}</figcaption>}
      </figure>
    </Section>
  )
}
