import React from 'react'

import { Eyebrow } from '@/components/ui/Eyebrow'
import { MultiLine } from '@/components/ui/MultiLine'
import type { FieldFn } from '@/lib/fieldFocus'

type Props = {
  eyebrow: string
  title: string
  titleId: string
  /** Pravá strana hlavičky (text, odkaz, šípky). */
  children?: React.ReactNode
  /** Trieda koreňa navyše (napr. `wrap`, `mid-head--48`). */
  className?: string
  /** Na mobile pod seba (`.stack-m` v návrhu). Časová os ho nemá. */
  stack?: boolean
  /** `data-field` v náhľade (A5), relatívne ku skupine sekcie: eyebrow, title. */
  field?: FieldFn
}

/**
 * Hlavička sekcií 02–04 homepage: eyebrow + H2
 * vľavo (gap 22 px), obsah vpravo zarovnaný na spodok.
 */
export function MidHead({
  eyebrow,
  title,
  titleId,
  children,
  className,
  stack = true,
  field,
}: Props) {
  const cls = ['mid-head', stack && 'stack-m', className].filter(Boolean).join(' ')
  return (
    <div className={cls}>
      <div className="mid-head-t">
        <Eyebrow field={field?.('eyebrow')}>{eyebrow}</Eyebrow>
        <h2 className="d fs-h2" id={titleId} {...field?.('title')}>
          <MultiLine text={title} />
        </h2>
      </div>
      {children}
    </div>
  )
}
