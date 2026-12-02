import React from 'react'

import { Section } from '@/components/layout/Section'
import { animAttr } from '@/components/ui/anim'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Img } from '@/components/ui/Img'
import { MultiLine } from '@/components/ui/MultiLine'
import { globalFields } from '@/lib/fieldFocus'
import type { ClubRule } from '@/payload-types'
import '@/styles/home-mid.css'

/**
 * 05 — Klubový poriadok `.man`: sticky ľavý stĺpec
 * s nadpisom a fotkou, vpravo očíslované pravidlá. `#poriadok` (kotva z pätičky) je nadpis.
 */
export async function ClubRules({ rules }: { rules: ClubRule }) {
  const f = await globalFields('club-rules')
  // Index v CMS (`rules.N.text`) sa drží aj po vynechaní prázdnych pravidiel.
  const items = (rules.rules ?? [])
    .map((rule, index) => ({ ...rule, index }))
    .filter((r) => r.text?.trim())
  const caption = rules.image?.caption?.trim()
  return (
    <Section glow="none" className="wrap man-sec" aria-labelledby="poriadok">
      <div className="man">
        <div className="man-side">
          <Eyebrow field={f('eyebrow')}>{rules.eyebrow}</Eyebrow>
          <h2 className="d fs-h2-rules" id="poriadok" {...f('title')}>
            <MultiLine text={rules.title} />
          </h2>
          {rules.image?.image && (
            <figure className="man-fig">
              <Img image={rules.image} anim="develop" sizes="(max-width: 760px) 100vw, 40vw" />
              {caption && <figcaption className="m">{caption}</figcaption>}
            </figure>
          )}
        </div>
        {items.length > 0 && (
          <ol className="rules">
            {items.map((rule, i) => (
              <li key={rule.id ?? i} {...animAttr('rise')}>
                <span className="d n">{String(i + 1).padStart(2, '0')}</span>
                <p {...f(`rules.${rule.index}.text`)}>{rule.text}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Section>
  )
}
