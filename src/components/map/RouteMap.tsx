'use client'

import React, { useEffect, useRef, useState } from 'react'

import { Btn } from '@/components/ui/Btn'
import { Opt } from '@/components/ui/Opt'
import { MAP } from '@/lib/copy'
import type { Direction, Site } from '@/payload-types'

import { MapSvg } from './MapSvg'
import { RouteLayer } from './RouteLayer'
import { ROUTE_IDS, type RouteId, stepDelay, stepNo } from './routes'

import '@/styles/map.css'

/** Prah viditeľnosti `.map-wrap`, od ktorého sa spustí kreslenie trasy (návrh `threshold: .35`). */
const MAP_IN_THRESHOLD = 0.35

/**
 * Mapka „Cesta do gymu“ v slote `#mapa` na homepage. Animácie sú CSS (map.css),
 * pozastavené kým `.map-wrap` nedostane `is-in` (IntersectionObserver 35 %). Prepnutie záložky
 * prekreslí trasu aj kroky (`key={route}` = nové prvky, animácie bežia odznova).
 */
export function RouteMap({
  directions,
  site,
}: {
  directions: Direction
  site: Pick<Site, 'mapsUrl'>
}) {
  const [route, setRoute] = useState<RouteId>('mhd')
  const [seen, setSeen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Fallback návrhu bez IntersectionObserver netreba — IO majú všetky prehliadače, kde beží React 19.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold: MAP_IN_THRESHOLD },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const steps = directions.modes[route].steps ?? []

  return (
    <div ref={ref} className={seen ? 'map-wrap is-in' : 'map-wrap'}>
      <figure className="map-frame">
        <MapSvg label={MAP.svgLabel}>
          <RouteLayer key={route} route={route} />
        </MapSvg>
        {directions.caption && <figcaption className="m">{directions.caption}</figcaption>}
      </figure>

      <div className="map-side">
        <div className="map-head">
          {directions.kicker && <p className="m">{directions.kicker}</p>}
          <h3 className="d fs-d52">{directions.title}</h3>
        </div>
        <div className="tt-filters" role="group" aria-label={MAP.modesLabel}>
          {ROUTE_IDS.map((id) => (
            <Opt key={id} on={route === id} onClick={() => setRoute(id)}>
              {directions.modes[id].label}
            </Opt>
          ))}
        </div>
        <ol key={route} className="check map-steps">
          {steps.map((s, i) => (
            <li key={s.id ?? i} style={{ animationDelay: stepDelay(i) }}>
              <span className="d ord fs-d30">{stepNo(i)}</span>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
        {site.mapsUrl && (
          <div className="map-actions">
            <Btn solid href={site.mapsUrl} arrow="→">
              {directions.mapsButtonLabel}
            </Btn>
          </div>
        )}
      </div>
    </div>
  )
}
