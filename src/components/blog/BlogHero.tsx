import Link from 'next/link'
import React from 'react'

import { Section } from '@/components/layout/Section'
import { FieldArea } from '@/components/ui/FieldArea'
import { MultiLine } from '@/components/ui/MultiLine'
import { Thai } from '@/components/ui/Thai'
import { BLOG } from '@/lib/copy'
import type { FieldFn } from '@/lib/fieldFocus'
import type { BlogPage } from '@/payload-types'

/** Hlavička blogu `.ph`: crumb, thai, H1 a perex vpravo dole. */
export function BlogHero({
  hero,
  field,
}: {
  hero: BlogPage['hero']
  /** `data-field` v náhľade (A5), relatívne k skupine `hero`. */
  field?: FieldFn
}) {
  return (
    <Section glow="r" className="wrap ph blog-ph" aria-labelledby="h-blog">
      <div className="blog-ph-in">
        <div className="blog-ph-title">
          <p className="m crumb">
            <Link href="/">{BLOG.crumbHome}</Link> /{' '}
            <FieldArea field={field?.('crumb')} inline>
              {hero.crumb}
            </FieldArea>
          </p>
          <Thai>{hero.thai}</Thai>
          <h1 className="d fs-h1" id="h-blog" {...field?.('title')}>
            <MultiLine text={hero.title} />
          </h1>
        </div>
        <p className="blog-ph-lede" {...field?.('lede')}>
          {hero.lede}
        </p>
      </div>
    </Section>
  )
}
