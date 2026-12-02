import React from 'react'

import type { Pricing } from '@/payload-types'

import { type Anim, animAttr } from './anim'

type TicketData = NonNullable<Pricing['tickets']>[number]

/** Vstupenka cenníka `.ticket` (gg.css r. 261–265); `highlight` = červená `.hl`. */
export function Ticket({
  ticket,
  anim,
  headingLevel = 'h3',
}: {
  ticket: TicketData
  anim?: Anim
  headingLevel?: 'h2' | 'h3'
}) {
  const H = headingLevel
  return (
    <article
      className={['ticket', ticket.highlight && 'hl'].filter(Boolean).join(' ')}
      {...animAttr(anim)}
    >
      {ticket.no && <p className="m">{ticket.no}</p>}
      <H className="d fs-d34">{ticket.title}</H>
      <p className="d fs-d84">{ticket.price}</p>
      {ticket.desc && <p className="ticket-desc">{ticket.desc}</p>}
      {(ticket.stubLeft || ticket.stubRight) && (
        <div className="ticket-stub">
          <span className="m">{ticket.stubLeft}</span>
          <span className="m">{ticket.stubRight}</span>
        </div>
      )}
    </article>
  )
}
