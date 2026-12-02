import React from 'react'

import { Img } from '@/components/ui/Img'
import type { Tournament } from '@/payload-types'

import '@/styles/home-bottom.css'

/**
 * Plagát Klubový Muay Thai Turnaj `#turnaj .poster`: papier
 * s dvojitým rámom, 3 údaje a perforovaný ústrižok. Odkaz na formulár len s URL.
 */
export function Poster({ tournament }: { tournament: Tournament }) {
  const { title, stats } = tournament
  const formUrl = tournament.formUrl?.trim()
  const hasStub = Boolean(tournament.stubText || formUrl)
  return (
    <article id="turnaj" className="poster" aria-labelledby="plagat">
      <div className="poster-in">
        {(tournament.kickerLeft || tournament.kickerRight) && (
          <div className="poster-top">
            <span className="m">{tournament.kickerLeft}</span>
            <span className="m">{tournament.kickerRight}</span>
          </div>
        )}
        <h2 id="plagat" className="d fs-poster poster-title">
          {title.line1}
          <br />
          <span className="red">{title.accent}</span>
          <br />
          {title.line3}
        </h2>
        {tournament.subtitle && <p className="poster-sub">{tournament.subtitle}</p>}
        <Img
          image={tournament.image}
          anim="develop"
          sizes="(max-width: 760px) calc(100vw - 72px), (max-width: 1360px) 40vw, 560px"
        />
        {!!stats?.length && (
          <div className="poster-stats">
            {stats.map((s) => (
              <div key={s.id ?? s.label}>
                <p className={['d fs-d40', s.accent && 'red'].filter(Boolean).join(' ')}>
                  {s.value}
                </p>
                <p className="m">{s.label}</p>
              </div>
            ))}
          </div>
        )}
        {hasStub && (
          <div className="stub">
            {tournament.stubText && <span className="m">{tournament.stubText}</span>}
            {formUrl && (
              <a className="m" href={formUrl}>
                {tournament.formLabel}
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
