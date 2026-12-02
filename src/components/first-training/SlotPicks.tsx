import React from 'react'

import type { FirstTrainingOption } from '@/lib/firstTraining'

/** Krok 02 `.slotpicks`: najbližšie termíny (max. 6). */
export function SlotPicks({
  options,
  value,
  labelledBy,
  onPick,
}: {
  options: FirstTrainingOption[]
  value: string | null
  labelledBy: string
  onPick: (key: string) => void
}) {
  return (
    <div className="slotpicks" role="group" aria-labelledby={labelledBy}>
      {options.map((o) => {
        const on = value === o.key
        return (
          <button
            key={o.key}
            type="button"
            className={on ? 'slotpick is-on' : 'slotpick'}
            aria-pressed={on}
            onClick={() => onPick(o.key)}
          >
            <span className="m">{o.dayName}</span>
            <span className="d fs-d34">{o.date}</span>
            <span className="sp-time d">{o.time}</span>
            <span className="sp-name">{o.name}</span>
          </button>
        )
      })}
    </div>
  )
}
