import React from 'react'

import type { FieldAttrs } from '@/lib/fieldFocus'

/** Číslo a názov sekcie „01 — Príbeh klubu“ — vždy celé červené, výnimka z mint pravidla. */
export function Eyebrow({
  id,
  className,
  style,
  field,
  children,
}: {
  /** Pre `aria-labelledby` sekcie bez vlastného nadpisu (Príbeh klubu). */
  id?: string
  className?: string
  style?: React.CSSProperties
  /** `data-field` v náhľade z adminu (A5). */
  field?: FieldAttrs
  children: React.ReactNode
}) {
  return (
    <p
      id={id}
      className={['m m--red', className].filter(Boolean).join(' ')}
      style={style}
      {...field}
    >
      {children}
    </p>
  )
}
