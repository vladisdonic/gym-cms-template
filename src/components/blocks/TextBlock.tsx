import { RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'

import { textConverters } from '@/components/article/Prose'
import { Section } from '@/components/layout/Section'
import { FieldArea, SectionHead } from '@/components/ui'
import { LANDING } from '@/lib/copy'
import type { TextBlock as Block } from '@/payload-types'

import type { BlockProps } from './types'

/** Blok „Text“: voliteľná hlavička sekcie (`.sec-head`) a text ako v článku (`.prose`). */
export function TextBlock({ block, index, glow, field }: BlockProps<Block>) {
  const titleId = `h-blok-${index}`
  const title = block.title?.trim()
  return (
    <Section
      glow={glow}
      className="sec-text"
      id={block.anchor ?? undefined}
      {...(title ? { 'aria-labelledby': titleId } : { 'aria-label': LANDING.textLabel })}
    >
      <div className="wrap">
        {(block.eyebrow || title) && (
          <SectionHead eyebrow={block.eyebrow} title={title} titleId={titleId} field={field} />
        )}
        <div className="prose">
          <FieldArea field={field('content')}>
            <RichText data={block.content} converters={textConverters} disableContainer />
          </FieldArea>
        </div>
      </div>
    </Section>
  )
}
