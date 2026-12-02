import React from 'react'

import { Section } from '@/components/layout/Section'
import { Print } from '@/components/ui/Print'
import { globalFields, within } from '@/lib/fieldFocus'
import type { Home, TimelineEntry } from '@/payload-types'
import '@/styles/home-mid.css'

import { MidHead } from './MidHead'
import { TimelineArrows } from './TimelineArrows'

const LIST_ID = 'casova-os'

/**
 * 04 — Časová os `.tl` so šípkami. Natívny horizontálny
 * scroll so snapom; posledná položka je „teraz“ (`.tl-now`, pulzujúca bodka).
 */
export async function Timeline({
  timeline,
  entries,
}: {
  timeline: Home['timeline']
  entries: TimelineEntry[]
}) {
  return (
    <Section glow="none" className="tl-sec" aria-labelledby="historia">
      <MidHead
        eyebrow={timeline.eyebrow}
        title={timeline.title}
        titleId="historia"
        className="wrap"
        stack={false}
        field={within(await globalFields('home'), 'timeline')}
      >
        {entries.length > 1 && <TimelineArrows listId={LIST_ID} />}
      </MidHead>
      {entries.length > 0 && (
        // tabIndex: posuvný zoznam musí byť dosiahnuteľný klávesnicou (šípky ←/→), axe
        // scrollable-region-focusable; názov zoznamu = nadpis sekcie.
        <div className="tl" id={LIST_ID} role="list" tabIndex={0} aria-labelledby="historia">
          {entries.map((entry, i) => (
            <div
              key={entry.id}
              className={i === entries.length - 1 ? 'tl-item tl-now' : 'tl-item'}
              role="listitem"
            >
              {entry.photo?.image && (
                <Print image={entry.photo} sizes="(max-width: 760px) 260px, 330px" />
              )}
              <div className="tl-line">
                <span className="tl-dot" aria-hidden="true" />
                <hr className="rule" />
              </div>
              <p className="d fs-d72">{entry.label}</p>
              <p className="d fs-d30 tl-title">{entry.title}</p>
              <p className="tl-text">{entry.text}</p>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}
