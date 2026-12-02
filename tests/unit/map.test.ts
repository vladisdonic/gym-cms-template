import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MapSvg } from '@/components/map/MapSvg'
import { RouteLayer } from '@/components/map/RouteLayer'
import { ROUTE_IDS, ROUTES, stepDelay, stepNo } from '@/components/map/routes'
import { MAP } from '@/lib/copy'

describe('MapSvg', () => {
  it.each(ROUTE_IDS)('vykreslí SVG s trasou %s a popiskom', (id) => {
    const html = renderToStaticMarkup(
      createElement(MapSvg, { label: MAP.svgLabel }, createElement(RouteLayer, { route: id })),
    )
    expect(html.startsWith('<svg')).toBe(true)
    expect(html).toContain(`aria-label="${MAP.svgLabel}"`)
    expect(html).toContain(`data-route="${id}"`)
  })

  it('id v defs sú unikátne pre každú inštanciu (useId)', () => {
    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(MapSvg, { label: 'a' }),
        createElement(MapSvg, { label: 'b' }),
      ),
    )
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids).toHaveLength(8)
    expect(new Set(ids).size).toBe(8)
    for (const [, ref] of html.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(ref)
  })
})

describe('routes', () => {
  it('trvanie bodky MHD 3,8 s, Pešo 4,6 s, Autom 5 s', () => {
    expect(ROUTE_IDS.map((id) => ROUTES[id].dur)).toEqual(['3.8s', '4.6s', '5s'])
  })

  it('úsek pešo má len Autom a bodka ho prejde po trase', () => {
    expect(ROUTES.mhd.walk).toBeUndefined()
    expect(ROUTES.peso.walk).toBeUndefined()
    expect(ROUTES.auto.motion.startsWith(ROUTES.auto.d)).toBe(true)
    expect(ROUTES.auto.motion.endsWith('L398.4 390')).toBe(true)
  })

  it('oneskorenie a čísla krokov podľa prototypu', () => {
    expect([0, 1, 2, 3].map(stepDelay)).toEqual(['0.15s', '0.27s', '0.39s', '0.51s'])
    expect([0, 3].map(stepNo)).toEqual(['01', '04'])
  })
})
