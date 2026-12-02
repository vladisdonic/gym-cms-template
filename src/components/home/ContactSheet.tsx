import React from 'react'

import { Section } from '@/components/layout/Section'
import { Img } from '@/components/ui/Img'
import { Lnk } from '@/components/ui/Lnk'
import { globalFields, within } from '@/lib/fieldFocus'
import { resolveHref } from '@/lib/links'
import type { Home, Site } from '@/payload-types'
import '@/styles/home-mid.css'

import { MidHead } from './MidHead'

type Frame = NonNullable<Home['sheet']['frames']>[number]

/**
 * Krúžky ceruzkou z návrhu — striedajú sa podľa poradia
 * zakrúžkovaných políčok. `pathLength=1`: nakreslený stav je `stroke-dashoffset: 0`,
 * engine ho kreslí od 1 → 0.
 */
const LOOP_PATHS = [
  'M 12 60 C 8 24, 70 6, 152 7 C 236 8, 294 28, 290 58 C 286 92, 214 108, 138 105 C 62 102, 6 84, 13 52 C 17 34, 44 20, 78 13',
  'M 16 54 C 10 22, 82 4, 160 8 C 238 12, 296 34, 288 64 C 280 96, 196 110, 124 104 C 52 98, 4 78, 14 48 C 20 30, 52 18, 92 12',
]

function SheetFrame({ frame, loop }: { frame: Frame; loop: number | null }) {
  return (
    <figure className="frame">
      <div className="pic">
        <Img
          image={frame.photo}
          anim="develop"
          sizes="(max-width: 760px) calc(50vw - 24px), (max-width: 1360px) calc(25vw - 32px), 308px"
        />
      </div>
      <figcaption className="m">
        <span>{frame.event}</span>
        <span>{frame.date}</span>
      </figcaption>
      {loop !== null && (
        <svg className="loop" viewBox="0 0 300 112" preserveAspectRatio="none" aria-hidden="true">
          <path pathLength={1} d={LOOP_PATHS[loop % LOOP_PATHS.length]} />
        </svg>
      )}
      {loop !== null && frame.tickLabel && (
        <span className="tick" aria-hidden="true">
          {frame.tickLabel}
        </span>
      )}
    </figure>
  )
}

/** 02 — Zo zápasov, kontaktný hárok `.sheet`. */
export async function ContactSheet({ sheet, site }: { sheet: Home['sheet']; site: Site }) {
  const f = within(await globalFields('home'), 'sheet')
  // Stránka alebo URL; prázdne = odkaz sa nezobrazí.
  const href = sheet.link ? resolveHref(sheet.link, site) : null
  const frames = sheet.frames ?? []
  // Poradie krúžku medzi zakrúžkovanými políčkami (null = bez krúžku).
  const loops = frames.map((frame, i) =>
    frame.circled ? frames.slice(0, i).filter((f) => f.circled).length : null,
  )
  return (
    <Section glow="none" className="wrap sheet-sec" aria-labelledby="harok">
      <MidHead
        eyebrow={sheet.eyebrow}
        title={sheet.title}
        titleId="harok"
        className="mid-head--sheet"
        field={f}
      >
        {(sheet.text || href) && (
          <div className="mid-aside">
            {sheet.text && (
              <p className="mid-head-p" {...f('text')}>
                {sheet.text}
              </p>
            )}
            {href && (
              <Lnk href={href} mono>
                {sheet.link.label}
              </Lnk>
            )}
          </div>
        )}
      </MidHead>
      {frames.length > 0 && (
        <div className="sheet">
          <div className="sprock" aria-hidden="true" />
          <div className="film">
            {frames.map((frame, i) => (
              <SheetFrame key={frame.id ?? i} frame={frame} loop={loops[i]} />
            ))}
          </div>
          <div className="sprock sprock--end" aria-hidden="true" />
        </div>
      )}
    </Section>
  )
}
