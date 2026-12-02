/**
 * Prepočet CSS `animation-timeline: view()` + `animation-range` na ScrollTrigger.
 *
 * Pre prvok s výškou `h` vo viewporte výšky `V` (`m = min(h, V)`) je bod rozsahu daný
 * vzdialenosťou hornej hrany prvku nad spodkom viewportu:
 * - `entry X%` → `X · m` (entry 100 % = spodok prvku na spodku, pri `h > V` horná hrana navrchu),
 * - `cover X%` → `X · (V + h)`.
 * ScrollTrigger zápis je potom `top bottom-=offset`.
 */
export type ViewRangeName = 'entry' | 'cover'
export type ViewRangePoint = `${ViewRangeName} ${number}%`
export type ViewRange = readonly [start: ViewRangePoint, end: ViewRangePoint]

/** Rozsahy efektov z gg.css r. 150–153 (tabuľka 6.3). */
export const VIEW_RANGES = {
  develop: ['entry 0%', 'entry 100%'],
  rise: ['entry 5%', 'entry 85%'],
  loop: ['entry 70%', 'cover 40%'],
  tick: ['entry 90%', 'cover 45%'],
} as const satisfies Record<string, ViewRange>

export function parseViewPoint(point: ViewRangePoint): { name: ViewRangeName; fraction: number } {
  const match = /^(entry|cover) (-?\d+(?:\.\d+)?)%$/.exec(point)
  if (!match) throw new Error(`Neplatný bod view() rozsahu: ${point}`)
  return { name: match[1] as ViewRangeName, fraction: Number(match[2]) / 100 }
}

/** Vzdialenosť hornej hrany prvku nad spodkom viewportu (px) v danom bode rozsahu. */
export function viewOffset(point: ViewRangePoint, h: number, V: number): number {
  const { name, fraction } = parseViewPoint(point)
  return fraction * (name === 'entry' ? Math.min(h, V) : V + h)
}

/** ScrollTrigger `start`/`end` reťazec (`top bottom-=…`) pre daný bod rozsahu. */
export function viewPosition(point: ViewRangePoint, h: number, V: number): string {
  const offset = viewOffset(point, h, V)
  return offset === 0 ? 'top bottom' : `top bottom-=${offset}`
}

/** Absolútna pozícia scrollu (px) pre prvok, ktorého horná hrana je v dokumente na `top`. */
export function viewScroll(point: ViewRangePoint, top: number, h: number, V: number): number {
  return top - V + viewOffset(point, h, V)
}
