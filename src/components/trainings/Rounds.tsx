import React from 'react'

import { Section } from '@/components/layout/Section'
import { Img, MultiLine, SectionHead } from '@/components/ui'
import { animAttr } from '@/components/ui/anim'
import type { FieldFn } from '@/lib/fieldFocus'
import type { TrainingsPage } from '@/payload-types'

/** 03 Štyri kolá `.steps`; čísla 01–04 dopĺňa komponent. */
export function Rounds({
  rounds,
  field,
}: {
  rounds: TrainingsPage['rounds']
  /** `data-field` v náhľade (A5), relatívne k záložke `rounds`. */
  field?: FieldFn
}) {
  return (
    <Section glow="r" className="sec-rounds" aria-labelledby="h-priebeh">
      <div className="wrap">
        <SectionHead
          eyebrow={rounds.eyebrow}
          title={rounds.title}
          titleId="h-priebeh"
          aside={rounds.text}
          field={field}
        />
        <div className="steps">
          {(rounds.items ?? []).map((item, i) => (
            <article key={item.id ?? i} className="step" {...animAttr('rise')}>
              <Img image={item.photo} anim="develop" sizes="(max-width: 760px) 50vw, 25vw" />
              <p className="d ord fs-d56">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="d fs-d36" {...field?.(`items.${i}.title`)}>
                {item.title}
              </h3>
              <p className="step-p" {...field?.(`items.${i}.text`)}>
                <MultiLine text={item.text} />
              </p>
            </article>
          ))}
        </div>
      </div>
    </Section>
  )
}
