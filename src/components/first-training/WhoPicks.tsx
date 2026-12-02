import React from 'react'

import { FIRST_TRAINING } from '@/lib/copy'
import type { Audience } from '@/lib/schedule'

import type { BookingTexts } from './types'

/** Krok 01 `.picks`: kto ide trénovať (thajské číslice ๑–๔ v `aria-hidden`). */
export function WhoPicks({
  options,
  value,
  labelledBy,
  onPick,
}: {
  options: BookingTexts['who']
  value: Audience | null
  labelledBy: string
  onPick: (who: Audience) => void
}) {
  return (
    <div className="picks" role="group" aria-labelledby={labelledBy}>
      {options.map((o, i) => {
        const on = value === o.key
        return (
          <button
            key={o.key}
            type="button"
            className={on ? 'pick is-on' : 'pick'}
            aria-pressed={on}
            onClick={() => onPick(o.key)}
          >
            <span className="pick-n d" lang="th" aria-hidden="true">
              {FIRST_TRAINING.thaiNumerals[i]}
            </span>
            <span className="d pick-t">{o.label}</span>
            {o.sub && <span className="m">{o.sub}</span>}
          </button>
        )
      })}
    </div>
  )
}
