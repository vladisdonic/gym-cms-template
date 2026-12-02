import React from 'react'

import { MultiLine } from './MultiLine'

export type FaqItem = { q: string; a: string; open?: boolean | null; id?: string | null }

/** Časté otázky — natívne `<details>`, „+“ sa pri otvorení otočí o 45° (gg.css r. 269–275). */
export function Faq({ items, className }: { items: FaqItem[]; className?: string }) {
  if (!items.length) return null
  return (
    <div className={['faq', className].filter(Boolean).join(' ')}>
      {items.map((item, i) => (
        <details key={item.id ?? i} open={item.open ?? undefined}>
          <summary>
            {item.q}
            <span className="pm" aria-hidden="true">
              +
            </span>
          </summary>
          <p className="ans">
            <MultiLine text={item.a} />
          </p>
        </details>
      ))}
    </div>
  )
}
