import { IBM_Plex_Mono, Kanit } from 'next/font/google'

// Self-hosted cez next/font (build stiahne súbory z Google Fonts, runtime nejde na Google).
// Fallback font s upravenými metrikami (size-adjust, ascent/descent) generuje next/font
// automaticky (adjustFontFallback) — text pri načítaní neposkočí.
// Premenné --font-* používa fonts.css v rodinách --f-display / --f-mono.
// Libre Caslon Text (telo textu) je mimo next/font — `fonts.css` a `CASLON_PRELOAD` nižšie.

// Nadpisy a thajský dekor: Kanit 800 (varianta návrhu data-font="kanit"), latin-ext pre
// diakritiku, thai pre มวยไทย a ๑๒๓ (7 kB, thajské slovo je v hero každej stránky — bez preloadu
// by sa sťahoval až po CSS a predĺžil FCP, ).
export const kanit = Kanit({
  weight: '800',
  subsets: ['latin', 'latin-ext', 'thai'],
  display: 'swap',
  variable: '--font-kanit',
})

// Bez adjustFontFallback: Google subsety Plex Mono nemajú šípky (→ U+2192) ani ✓ a upravený
// fallback (Arial) by ich kreslil širšie a iným tvarom. Prototyp ich kreslí cez ui-monospace.
export const plexMono = IBM_Plex_Mono({
  weight: ['400', '500'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  adjustFontFallback: false,
  fallback: ['ui-monospace', 'monospace'],
  variable: '--font-plex-mono',
})

export const fontVariables = [kanit.variable, plexMono.variable].join(' ')

/**
 * Libre Caslon Text: súbory v `public/fonts` (Google subsety latin + latin-ext, rovnaké ako
 * z next/font), @font-face v `fonts.css`. Prednačíta sa len regular — kurzíva a tučný (4 súbory,
 * ~57 kB) sa s next/font prednačítavali na každej stránke, hoci ich má len časť textov.
 * Jeden `next/font` volaním nejde prednačítať len časť rezov a druhá rodina by kurzívu syntetizovala.
 */
export const CASLON_PRELOAD = [
  '/fonts/libre-caslon-text-400-latin.woff2',
  '/fonts/libre-caslon-text-400-latin-ext.woff2',
] as const

/**
 * Kurzíva Caslonu (lede v hero úvodu, nad záhybom) — prednačíta ju len `Hero` cez `ui/Preload`
 * (nie `preload` zo server komponentu — ten by sa poslal aj v prefetchi úvodu z iných stránok).
 */
export const CASLON_ITALIC_PRELOAD = [
  '/fonts/libre-caslon-text-400i-latin.woff2',
  '/fonts/libre-caslon-text-400i-latin-ext.woff2',
] as const
