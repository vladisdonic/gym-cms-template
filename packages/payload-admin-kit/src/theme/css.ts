import type { AdminKitTitleFont } from '../types'

/** Predvolený akcent návrhu. */
export const DEFAULT_ACCENT = '#2F5BEA'

/**
 * Písma nadpisov dokumentu (`{{titleFamily}}`). Projekt načíta zvolené písmo cez next/font
 * v `(payload)/layout.tsx` s premennou `--font-newsreader` / `--font-space-grotesk`.
 */
export const TITLE_FONTS: Record<AdminKitTitleFont, string> = {
  inter: 'var(--font-ui)',
  newsreader: "var(--font-newsreader, 'Newsreader'), Georgia, 'Times New Roman', serif",
  'space-grotesk': "var(--font-space-grotesk, 'Space Grotesk'), var(--font-ui)",
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

/**
 * CSS s premennými šablóny pre `<style>` v adminu. `:root:root` má vyššiu špecificitu ako
 * `:root` v tokens.css, takže poradie štýlov v `<head>` nehrá rolu. Hodnoty sa overujú,
 * aby sa do CSS nedostalo nič iné ako farba a známe písmo.
 */
export const themeCss = ({
  accent = DEFAULT_ACCENT,
  titleFont = 'inter',
}: {
  accent?: string
  titleFont?: AdminKitTitleFont
}): string => {
  if (!HEX.test(accent)) {
    throw new Error(`adminKit: accent musí byť hex farba (#RGB alebo #RRGGBB), dostal „${accent}“`)
  }
  const font = TITLE_FONTS[titleFont]
  if (!font) {
    throw new Error(
      `adminKit: titleFont musí byť ${Object.keys(TITLE_FONTS).join(' | ')}, dostal „${titleFont}“`,
    )
  }
  return `:root:root{--accent:${accent};--font-title:${font}}`
}
