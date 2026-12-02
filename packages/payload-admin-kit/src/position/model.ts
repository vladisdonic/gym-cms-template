/**
 * Výrez fotky klikom: hodnota poľa `object-position` („50% 28%“) ↔ bod
 * v percentách. Bez Reactu → unit testy; projekt overuje zhodu s validátorom `imageRef`
 * a `parsePosition` webu (tests/unit/position.test.ts).
 */
import { clampPercent } from '../media/model'

export type Point = { x: number; y: number }

const CENTER: Point = { x: 50, y: 50 }

/** „62% 38%“ → { x: 62, y: 38 }; prázdne alebo neplatné = stred (ako web). */
export const parsePositionValue = (value: unknown): Point => {
  if (typeof value !== 'string') return CENTER
  const parts = value.trim().split(/\s+/)
  const pct = (part: string | undefined): number | null => {
    const match = part ? /^(-?\d+(?:\.\d+)?)%$/.exec(part) : null
    return match ? clampPercent(Number(match[1])) : null
  }
  const x = pct(parts[0])
  const y = pct(parts[1] ?? parts[0])
  return x === null || y === null ? CENTER : { x, y }
}

/** Bod → hodnota poľa: celé percentá 0–100 („62% 38%“), prejde validátorom imageRef. */
export const formatPosition = ({ x, y }: Point): string => `${clampPercent(x)}% ${clampPercent(y)}%`

/** Cesta súrodeneckého poľa: `cover.position` + `image` → `cover.image`. */
export const siblingPath = (path: string, name: string): string => {
  const dot = path.lastIndexOf('.')
  return dot < 0 ? name : `${path.slice(0, dot)}.${name}`
}
