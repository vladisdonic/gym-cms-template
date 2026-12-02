import React from 'react'

import type { FieldFn } from '@/lib/fieldFocus'

import { MultiLine } from './MultiLine'

type Props = {
  /** Mono popis nad nadpisom (mint, nie eyebrow): „Prvý tréning“, „Chceš raz zápasiť aj ty?“. */
  kicker?: string | null
  title: string
  /** Veľkosť nadpisu (3.3): Tréningy `fs-h2-faq`, článok `fs-art-cta`. */
  titleClass?: string
  /** Tlačidlá vpravo. */
  children?: React.ReactNode
  /** `data-field` v náhľade (A5), relatívne ku skupine výzvy: kicker, title. */
  field?: FieldFn
}

/** Pás s výzvou `.cta-band`. */
export function CtaBand({ kicker, title, titleClass = 'fs-h2-faq', children, field }: Props) {
  return (
    <div className="cta-band">
      <div className="cta-band-t">
        {kicker && (
          <p className="m" {...field?.('kicker')}>
            {kicker}
          </p>
        )}
        <h2 className={`d ${titleClass}`} {...field?.('title')}>
          <MultiLine text={title} />
        </h2>
      </div>
      {children && <div className="btn-row">{children}</div>}
    </div>
  )
}
