import React from 'react'

import { Section } from '@/components/layout/Section'
import { Lnk, MultiLine, SectionHead } from '@/components/ui'
import type { FieldFn } from '@/lib/fieldFocus'
import type { TrainingsPage } from '@/payload-types'

/** 05 Prídeš prvýkrát? `.visit`. */
export function FirstVisit({
  visit,
  field,
}: {
  visit: TrainingsPage['firstVisit']
  /** `data-field` v náhľade (A5), relatívne k záložke `firstVisit`. */
  field?: FieldFn
}) {
  return (
    <Section glow="r" className="sec-visit" aria-labelledby="h-prvy">
      <div className="wrap">
        <SectionHead eyebrow={visit.eyebrow} title={visit.title} titleId="h-prvy" field={field} />
        <div className="visit">
          <div className="visit-col">
            <h3 className="d fs-d40" {...field?.('bringTitle')}>
              {visit.bringTitle}
            </h3>
            <ul className="check">
              {(visit.bring ?? []).map((b, i) => (
                <li key={b.id ?? i}>
                  <span className="d ord fs-d30">{String(i + 1).padStart(2, '0')}</span>
                  <span {...field?.(`bring.${i}.text`)}>
                    <MultiLine text={b.text} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="visit-col">
            <h3 className="d fs-d40" {...field?.('findTitle')}>
              {visit.findTitle}
            </h3>
            <ul className="check">
              {(visit.find ?? []).map((f, i) => (
                <li key={f.id ?? i}>
                  <span className="d ord fs-d30">{f.letter}</span>
                  <span {...field?.(`find.${i}.text`)}>
                    {f.text}
                    {f.linkLabel && f.linkHref && (
                      <>
                        {' '}
                        <Lnk href={f.linkHref}>{f.linkLabel}</Lnk>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  )
}
