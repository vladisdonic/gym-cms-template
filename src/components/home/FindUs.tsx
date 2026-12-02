import React from 'react'

import { Btn } from '@/components/ui/Btn'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { MultiLine } from '@/components/ui/MultiLine'
import { globalFields, within } from '@/lib/fieldFocus'
import type { Home, Site } from '@/payload-types'

import '@/styles/home-bottom.css'

/**
 * 07 — Kde nás nájdete `.find` v sekcii `#kontakt`. Nadpis `#kde`
 * pomenúva celú sekciu (`aria-labelledby` v page.tsx); „Navigovať“ vedie na slot `#mapa`.
 * Jediný forest glow na homepage (vpravo, cez celú šírku okna) — mapa, podpora mesta a pätička
 * pod ním ostávajú čierne (3.4, schválené 2026-11-15).
 */
export async function FindUs({
  find,
  site,
}: {
  find: Home['find']
  site: Pick<Site, 'phone' | 'email'>
}) {
  const f = within(await globalFields('home'), 'find')
  return (
    <div className="find glow-r">
      <div className="find-head">
        <Eyebrow field={f('eyebrow')}>{find.eyebrow}</Eyebrow>
        <h2 className="d fs-h2-find" id="kde" {...f('title')}>
          <MultiLine text={find.title} />
        </h2>
        {find.subtitle && (
          <p className="find-sub" {...f('subtitle')}>
            {find.subtitle}
          </p>
        )}
      </div>
      <div className="find-contact">
        <a href={`tel:${site.phone.tel}`} className="d fs-d44 find-tel">
          {site.phone.display}
        </a>
        <a href={`mailto:${site.email}`} className="find-mail">
          {site.email}
        </a>
        <div className="find-ctas">
          <Btn solid href="/prvy-trening" {...f('ctaLabel')}>
            {find.ctaLabel}
          </Btn>
          <Btn href="#mapa" {...f('navigateLabel')}>
            {find.navigateLabel}
          </Btn>
        </div>
      </div>
    </div>
  )
}
