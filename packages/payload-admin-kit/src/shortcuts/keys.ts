/**
 * Zápis klávesových skratiek a ich zobrazenie podľa systému (⌘ na Macu, Ctrl inde).
 * Čisté funkcie bez Reactu → unit testy.
 *
 * Zápis: `+` spája klávesy stlačené naraz, medzera oddeľuje kroky sekvencie.
 *   `mod+k` → ⌘K / Ctrl+K · `mod+enter` → ⌘↵ / Ctrl+↵ · `g c` → G C · `?` → ?
 */

/** Mac a zariadenia Apple (iPad s klávesnicou má tiež ⌘). */
export const isMacPlatform = (platform: string): boolean => /mac|iphone|ipad|ipod/i.test(platform)

const NAMED: Record<string, { mac: string; other: string }> = {
  mod: { mac: '⌘', other: 'Ctrl' },
  shift: { mac: '⇧', other: 'Shift' },
  alt: { mac: '⌥', other: 'Alt' },
  enter: { mac: '↵', other: '↵' },
  esc: { mac: 'esc', other: 'Esc' },
  up: { mac: '↑', other: '↑' },
  down: { mac: '↓', other: '↓' },
}

const cap = (key: string, mac: boolean): string => {
  const named = NAMED[key.toLowerCase()]
  if (named) return mac ? named.mac : named.other
  return key.length === 1 ? key.toLocaleUpperCase('sk') : key
}

/**
 * Text každého kroku skratky: na Macu bez oddeľovača (`⌘K`), inde s `+` (`Ctrl+K`);
 * `g c` → `['G', 'C']`.
 */
export const formatSteps = (combo: string, mac: boolean): string[] =>
  combo
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    // `+` samotný (alebo na konci) je kláves, nie oddeľovač
    .map((step) =>
      step
        .split(/\+(?!$)/)
        .map((key) => cap(key, mac))
        .join(mac ? '' : '+'),
    )

/** Celá skratka ako text, kroky oddelené medzerou (`⌘K`, `Ctrl+K`, `G C`). */
export const formatKeys = (combo: string, mac: boolean): string => formatSteps(combo, mac).join(' ')
