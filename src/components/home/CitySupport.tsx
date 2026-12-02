import React from 'react'

import { Img } from '@/components/ui/Img'
import { supportLead } from '@/lib/citySupport'
import { globalFields } from '@/lib/fieldFocus'
import type { CitySupport as CitySupportData } from '@/payload-types'

import '@/styles/home-bottom.css'

/** Podpora mesta `#podpora .support` v sekcii `#kontakt`. */
export async function CitySupport({ support }: { support: CitySupportData }) {
  const f = await globalFields('city-support')
  return (
    <div className="support" id="podpora">
      <div className="support-logo">
        <Img image={support.logo} sizes="(max-width: 760px) 192px, 232px" intrinsic />
      </div>
      <div className="support-body">
        {support.label && (
          <p className="m" {...f('label')}>
            {support.label}
          </p>
        )}
        <h3 className="d fs-d44" {...f('title')}>
          {support.title}
        </h3>
        <p className="support-text" {...f('text')}>
          {supportLead(support.lead, support.amount, support.year)} {support.text}
        </p>
      </div>
    </div>
  )
}
