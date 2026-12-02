'use client'

import React, { useMemo, useState } from 'react'

import { FIRST_TRAINING } from '@/lib/copy'
import { doneTitle, type FirstTrainingSlot, upcoming } from '@/lib/firstTraining'
import type { Audience } from '@/lib/schedule'

import { DoneTicket } from './DoneTicket'
import { SlotPicks } from './SlotPicks'
import { StepHead } from './StepHead'
import type { BookingTexts } from './types'
import { WhoPicks } from './WhoPicks'

type State = { who: Audience | null; slot: string | null; now: number }

const [STEP_WHO, STEP_WHEN, STEP_DONE] = FIRST_TRAINING.steps

/**
 * `.book-card`: kto → kedy → hotovo. Lokálny stav, nič sa
 * neodosiela ani neukladá. Termíny sa počítajú až v prehliadači (stránka je statická) v čase
 * výberu „kto“, v Europe/Bratislava.
 */
export function Booking({
  texts,
  slots,
  closures,
}: {
  texts: BookingTexts
  slots: FirstTrainingSlot[]
  closures: string[]
}) {
  const [state, setState] = useState<State>({ who: null, slot: null, now: 0 })
  const options = useMemo(
    () => (state.who ? upcoming(slots, state.who, closures, state.now) : []),
    [slots, closures, state.who, state.now],
  )
  const selected = options.find((o) => o.key === state.slot) ?? null

  return (
    <div className="book-card" role="region" aria-label={FIRST_TRAINING.bookingLabel}>
      <div className="book-body">
        <div className="book-q">
          <StepHead n={STEP_WHO} id="book-step-who">
            {texts.stepWho}
          </StepHead>
        </div>
        <WhoPicks
          options={texts.who}
          value={state.who}
          labelledBy="book-step-who"
          onPick={(who) => setState({ who, slot: null, now: Date.now() })}
        />
      </div>

      <div className="book-body book-sep">
        <div className="book-q">
          <StepHead n={STEP_WHEN} id="book-step-when">
            {texts.stepWhen}
          </StepHead>
        </div>
        {!state.who ? (
          <p className="book-hint">{texts.hint}</p>
        ) : options.length ? (
          <SlotPicks
            options={options}
            value={state.slot}
            labelledBy="book-step-when"
            onPick={(slot) => setState((s) => ({ ...s, slot }))}
          />
        ) : (
          <p className="book-hint">{texts.emptyText}</p>
        )}
      </div>

      {selected && <DoneTicket step={STEP_DONE} option={selected} texts={texts} />}

      {/* Čítačke oznámi vstupenku, ktorá sa zobrazí pod výberom (mimo návrhu, a11y). */}
      <p className="sr-only" aria-live="polite">
        {selected ? doneTitle(texts.doneTitle, selected) : ''}
      </p>
    </div>
  )
}
