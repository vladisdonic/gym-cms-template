/**
 * Čisté pomocné funkcie OG obrázkov — výrez fotky a veľkosť titulku.
 * Vykreslenie (`next/og`, fonty, sharp) je v `ogImage.tsx`.
 */

export const OG_SIZE = { width: 1200, height: 630 } as const

/** Fotka v „printe“ vpravo (papierový rám ako `.print` na webe). */
export const OG_PHOTO = { width: 400, height: 470 } as const

export type CropBox = { left: number; top: number; width: number; height: number }

/** „50% 28%“ (`imageRef.position`, CSS object-position) → [0.5, 0.28]; chýba = stred. */
export const parsePosition = (position: string | null | undefined): [number, number] => {
  const parts = (position ?? '').trim().split(/\s+/)
  const pct = (value: string | undefined): number => {
    const m = value ? /^(-?\d+(?:\.\d+)?)%$/.exec(value) : null
    return m ? Math.min(Math.max(Number(m[1]) / 100, 0), 1) : 0.5
  }
  return [pct(parts[0]), pct(parts[1] ?? parts[0])]
}

/**
 * Výrez s pomerom cieľa ako CSS `object-fit: cover` + `object-position`: z originálu
 * `width × height` sa vyreže najväčší obdĺžnik s pomerom `target`, posunutý podľa `position`.
 */
export const cropBox = (
  width: number,
  height: number,
  target: { width: number; height: number },
  position?: string | null,
): CropBox => {
  const [px, py] = parsePosition(position)
  const ratio = target.width / target.height
  const cropW = Math.min(width, Math.round(height * ratio))
  const cropH = Math.min(height, Math.round(width / ratio))
  return {
    left: Math.round((width - cropW) * px),
    top: Math.round((height - cropH) * py),
    width: cropW,
    height: cropH,
  }
}

/** Veľkosť titulku (Kanit) podľa dĺžky najdlhšieho riadku a počtu riadkov. */
export const titleFontSize = (lines: readonly string[], withPhoto: boolean): number => {
  const longest = Math.max(0, ...lines.map((l) => l.length))
  const chars = longest * Math.max(1, lines.length)
  const scale = withPhoto ? 1 : 1.25
  if (chars <= 14) return Math.round(76 * scale)
  if (chars <= 36) return Math.round(60 * scale)
  if (chars <= 60) return Math.round(50 * scale)
  return Math.round(42 * scale)
}

/** Riadky titulku: `\n` z CMS (multilineText) ostáva, prázdne riadky preč. Prázdny CMS → []. */
export const titleLines = (title: string | null | undefined): string[] =>
  (title ?? '')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

/** Doména webu bez protokolu pre pätu OG obrázka („example.com“). */
export const displayHost = (url: string): string =>
  url
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '')
