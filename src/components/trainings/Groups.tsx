import React from 'react'

import { Section } from '@/components/layout/Section'
import { SectionHead, Tag } from '@/components/ui'
import { animAttr } from '@/components/ui/anim'
import { type Slot, summary } from '@/lib/schedule'
import type { FieldFn } from '@/lib/fieldFocus'
import type { Training, TrainingsPage } from '@/payload-types'

/** 01 Skupiny `.groups`; „kedy“ = `summary()` alebo `whenOverride`. */
export function Groups({
  head,
  trainings,
  slots,
  field,
}: {
  head: TrainingsPage['groups']
  trainings: Training[]
  /** Aktívny rozvrh. */
  slots: Slot[]
  /** `data-field` hlavičky v náhľade (A5), relatívne k záložke `groups`. */
  field?: FieldFn
}) {
  return (
    <Section glow="l" className="sec-groups" aria-labelledby="h-skupiny">
      <div className="wrap">
        <SectionHead
          eyebrow={head.eyebrow}
          title={head.title}
          titleId="h-skupiny"
          aside={head.text}
          field={field}
        />
        <div className="groups">
          {trainings.map((t) => {
            const when = summary(t, slots)
            return (
              <article key={t.id} className="grp" {...animAttr('rise')}>
                {!!t.tags?.length && (
                  <div className="grp-tags">
                    {t.tags.map((tag, i) => (
                      <Tag key={tag.id ?? i} hot={Boolean(tag.hot)} plain={!tag.hot}>
                        {tag.label}
                      </Tag>
                    ))}
                  </div>
                )}
                <h3 className="d fs-d44">{t.name}</h3>
                {t.description && <p className="grp-desc">{t.description}</p>}
                {when && (
                  <div className="grp-when">
                    <span className="m">{when.when}</span>
                    {when.time && <span className="slot-t">{when.time}</span>}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>
    </Section>
  )
}
