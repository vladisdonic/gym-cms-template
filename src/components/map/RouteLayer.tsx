import React from 'react'

import { ROUTES, type RouteId } from './routes'

/** Vrstva trasy v MapSvg: žiara, červená čiara, úsek pešo (Autom) a bodka s `<animateMotion>`. */
export function RouteLayer({ route }: { route: RouteId }) {
  const r = ROUTES[route]
  return (
    <g data-route={route}>
      <path className="route-glow" d={r.d} />
      <path className="route" pathLength={1} d={r.d} />
      {r.walk && <path className="route-walk" d={r.walk} />}
      <circle r="7" className="route-dot">
        <animateMotion dur={r.dur} repeatCount="indefinite" path={r.motion} />
      </circle>
    </g>
  )
}
