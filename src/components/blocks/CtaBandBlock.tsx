import React from 'react'

import { Section } from '@/components/layout/Section'
import { CtaBand } from '@/components/ui'
import { LANDING } from '@/lib/copy'
import type { CtaBandBlock as Block } from '@/payload-types'

import { blockButtons } from './Buttons'
import type { BlockProps } from './types'

/** Blok „Výzva (CTA pás)“: `.cta-band` ako na konci Tréningov. */
export function CtaBandBlock({ block, glow, site, field }: BlockProps<Block>) {
  return (
    <Section
      glow={glow}
      className="sec-cta"
      id={block.anchor ?? undefined}
      aria-label={block.kicker?.trim() || LANDING.ctaLabel}
    >
      <div className="wrap">
        <CtaBand kicker={block.kicker} title={block.title} field={field}>
          {blockButtons(block.buttons, site, field)}
        </CtaBand>
      </div>
    </Section>
  )
}
