import type { NavCurrent, NavTarget } from './copy'

/**
 * Od tejto šírky je desktopový nav (odkazy + CTA) 1:1 s návrhom, pod ňou hamburger
 * a MobileMenu. Rovnaká hodnota je v media queries v layout.css.
 */
export const NAV_DESKTOP_MIN = 1024

/** Kotva na homepage je `#klub`, z podstránok `/#klub`. */
export const navHref = (target: NavTarget, onHome: boolean): string =>
  'path' in target ? target.path : `${onHome ? '' : '/'}#${target.anchor}`

/**
 * `aria-current` položky navigácie: `page` na jej vlastnej stránke, `true` na podstránke sekcie
 * (článok → Blog). Inak `undefined`.
 */
export const navCurrent = (
  target: NavTarget,
  current: NavCurrent | null | undefined,
): 'page' | 'true' | undefined => {
  if (!('path' in target) || !current) return undefined
  if (target.path === '/treningy' && current === 'treningy') return 'page'
  if (target.path === '/blog' && current === 'blog') return 'page'
  if (target.path === '/blog' && current === 'clanok') return 'true'
  return undefined
}
