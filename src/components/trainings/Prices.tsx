import React from 'react'

import { Section } from '@/components/layout/Section'
import { SectionHead, Ticket } from '@/components/ui'
import type { FieldFn } from '@/lib/fieldFocus'
import type { Pricing } from '@/payload-types'

/** 04 Cenník `.prices` z globalu Cenník. */
export function Prices({
  pricing,
  field,
}: {
  pricing: Pricing
  /** `data-field` globalu Cenník v náhľade (A5). */
  field?: FieldFn
}) {
  return (
    <Section glow="l" className="sec-prices" aria-labelledby="h-cennik">
      <div className="wrap">
        <SectionHead
          eyebrow={pricing.eyebrow}
          title={pricing.title}
          titleId="h-cennik"
          aside={pricing.text}
          field={field}
        />
        <div className="prices">
          {(pricing.tickets ?? []).map((t, i) => (
            <Ticket key={t.id ?? i} ticket={t} />
          ))}
        </div>
      </div>
    </Section>
  )
}
