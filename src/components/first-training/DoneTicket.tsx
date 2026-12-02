import React from 'react'

import { Btn, MultiLine } from '@/components/ui'
import { doneTitle, type FirstTrainingOption } from '@/lib/firstTraining'
import { icsHref } from '@/lib/ics'

import { StepHead } from './StepHead'
import type { BookingTexts } from './types'

const num = (i: number) => String(i + 1).padStart(2, '0')

/** Krok 03 `.book-done`: vstupenka (animácia `ticketIn`), čo si zobrať, kalendár a cesta. */
export function DoneTicket({
  step,
  option,
  texts,
}: {
  step: string
  option: FirstTrainingOption
  texts: BookingTexts
}) {
  const t = texts.ticket
  return (
    <div className="book-body book-sep book-done">
      <div className="book-q">
        <StepHead n={step} id="book-step-done">
          {texts.stepDone}
        </StepHead>
        <h2 className="d fs-d52">{doneTitle(texts.doneTitle, option)}</h2>
      </div>
      <div className="done-ticket">
        <div className="dt-row">
          <span className="m m--paper">{t.label}</span>
          <span className="d fs-d30">{option.name}</span>
        </div>
        <div className="dt-grid">
          <div>
            <span className="m m--paper">{t.dateLabel}</span>
            <span className="d fs-d34">{option.ticketDate}</span>
          </div>
          <div>
            <span className="m m--paper">{t.timeLabel}</span>
            <span className="d fs-d34">{option.time}</span>
          </div>
          <div>
            <span className="m m--paper">{t.placeLabel}</span>
            <span className="d fs-d34">{t.place}</span>
          </div>
        </div>
        {(t.stubLeft || t.stubRight) && (
          <div className="dt-stub">
            {t.stubLeft && <span className="m m--paper">{t.stubLeft}</span>}
            {t.stubRight && <span className="m m--paper">{t.stubRight}</span>}
          </div>
        )}
      </div>
      {texts.bring.length > 0 && (
        <ul className="check">
          {texts.bring.map((b, i) => (
            <li key={b.id ?? i}>
              <span className="d ord fs-d26">{num(i)}</span>
              <span>
                <MultiLine text={b.text} />
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="book-actions">
        {/* Route handler s Content-Disposition: attachment — obyčajný odkaz, nie next/link. */}
        <a className="btn btn-solid" href={icsHref(option.slotId, option.day)}>
          {texts.buttons.calendar}
        </a>
        <Btn href="/#mapa">{texts.buttons.directions}</Btn>
      </div>
    </div>
  )
}
