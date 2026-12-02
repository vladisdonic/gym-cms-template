import React from 'react'

import type { FieldFn } from '@/lib/fieldFocus'

import { Eyebrow } from './Eyebrow'
import { MultiLine } from './MultiLine'

type Props = {
  /** Prázdne = bez eyebrow (voliteľné pri bloku Text landing stránky). */
  eyebrow?: string | null
  /** Prázdne = bez nadpisu. */
  title?: string | null
  /** `id` nadpisu pre `aria-labelledby` sekcie. */
  titleId?: string
  /** Veľkosť nadpisu z type.css (3.3); default H2 sekcií. */
  titleClass?: string
  /** Text vpravo (19 px, `--mute`, max 400 px). */
  aside?: React.ReactNode
  style?: React.CSSProperties
  /** `data-field` v náhľade (A5), relatívne ku skupine `sectionHead()`: eyebrow, title, text. */
  field?: FieldFn
}

/** Hlavička sekcie `.sec-head`: eyebrow + H2 vľavo, krátky text vpravo. */
export function SectionHead({
  eyebrow,
  title,
  titleId,
  titleClass = 'fs-h2',
  aside,
  style,
  field,
}: Props) {
  return (
    <div className="sec-head" style={style}>
      <div className="sec-head-t">
        {eyebrow && <Eyebrow field={field?.('eyebrow')}>{eyebrow}</Eyebrow>}
        {title && (
          <h2 className={`d ${titleClass}`} id={titleId} {...field?.('title')}>
            <MultiLine text={title} />
          </h2>
        )}
      </div>
      {aside && (
        <p className="sec-head-p" {...field?.('text')}>
          {aside}
        </p>
      )}
    </div>
  )
}
