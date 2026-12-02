import React from 'react'

import type { FieldAttrs } from '@/lib/fieldFocus'

/**
 * `data-field` pre text bez vlastného prvku (A5). Len v náhľade z adminu pridá obal, na
 * verejnom webe vráti obsah bez zmeny DOM:
 * - predvolene `<div style="display: contents">` (rich text s `disableContainer`; layout ani
 *   CSS selektory sa nezmenia),
 * - `inline` = `<span>` (časť riadku, napr. text v drobčekovej navigácii).
 */
export function FieldArea({
  field,
  inline,
  children,
}: {
  field?: FieldAttrs
  inline?: boolean
  children: React.ReactNode
}) {
  if (!field) return children
  if (inline) return <span {...field}>{children}</span>
  return (
    <div style={{ display: 'contents' }} {...field}>
      {children}
    </div>
  )
}
