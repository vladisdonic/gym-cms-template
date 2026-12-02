import React from 'react'

import { PageHeroView } from '@/components/layout/PageHeroView'
import { LANDING } from '@/lib/copy'
import type { PageHeaderBlock as Block } from '@/payload-types'

import { blockButtons } from './Buttons'
import type { BlockProps } from './types'

/** Blok „Hlavička stránky“: `.ph` ako na Tréningoch, bez štatistík rozvrhu. */
export function PageHeaderBlock({ block, index, glow, site, field }: BlockProps<Block>) {
  return (
    <PageHeroView
      crumbHome={LANDING.crumbHome}
      crumb={block.crumb}
      thai={block.thai}
      title={block.title}
      lede={block.lede}
      headingId={`h-blok-${index}`}
      image={block.image}
      buttons={blockButtons(block.buttons, site, field)}
      glow={glow}
      id={block.anchor ?? undefined}
      field={field}
    />
  )
}
