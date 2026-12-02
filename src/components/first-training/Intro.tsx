import Link from 'next/link'
import React from 'react'

import { Btn, FieldArea, MultiLine, Print, Thai } from '@/components/ui'
import { FIRST_TRAINING } from '@/lib/copy'
import { globalFields } from '@/lib/fieldFocus'
import type { FirstTraining, Site } from '@/payload-types'

/** Ľavý stĺpec `.book-intro`: crumb, thai, H1, úvod, fotka, telefón. */
export async function Intro({ page, site }: { page: FirstTraining; site: Site }) {
  const f = await globalFields('first-training')
  return (
    <div className="book-intro">
      <p className="m crumb">
        <Link href="/">{FIRST_TRAINING.crumbHome}</Link> /{' '}
        <FieldArea field={f('crumb')} inline>
          {page.crumb}
        </FieldArea>
      </p>
      <Thai>{page.thai}</Thai>
      <h1 className="d fs-h1-first" id="h-prvy" {...f('title')}>
        <MultiLine text={page.title} />
      </h1>
      <p className="book-lede" {...f('lede')}>
        {page.lede}
      </p>
      <Print figure image={page.image} className="book-print" imgStyle={{ aspectRatio: '4 / 3' }} />
      <div className="book-alt">
        {page.askLabel && (
          <p className="m" {...f('askLabel')}>
            {page.askLabel}
          </p>
        )}
        <div>
          <Btn href={`tel:${site.phone.tel}`}>{site.phone.display}</Btn>
        </div>
      </div>
    </div>
  )
}
