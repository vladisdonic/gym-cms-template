import type Lenis from 'lenis'

/** Výška navu z tokenu `--nav-h` (88 px, ≤760 px 72 px). */
export function navHeight(): number {
  const value = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'))
  return Number.isFinite(value) ? value : 0
}

export function hashTarget(hash: string): HTMLElement | null {
  if (!hash || hash === '#') return null
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)))
  } catch {
    return null
  }
}

/**
 * Poloha prvku v toku stránky. Prilepený sticky prvok (kapitoly) alebo prvok v sticky predkovi by
 * `getBoundingClientRect()` vrátil v prilepenej pozícii (napr. top 0) — počas merania ich preto
 * dočasne odlepíme (relative bez posunu), rovnako ako reveal engine pri `refresh()`.
 */
function flowTop(el: Element): number {
  const unstick: HTMLElement[] = []
  for (let a: Element | null = el; a && a !== document.body; a = a.parentElement) {
    if (a instanceof HTMLElement && getComputedStyle(a).position === 'sticky') unstick.push(a)
  }
  const saved = unstick.map((a) => a.style.cssText)
  unstick.forEach((a) => {
    a.style.position = 'relative'
    a.style.inset = 'auto'
  })
  const top = el.getBoundingClientRect().top + window.scrollY
  unstick.forEach((a, i) => (a.style.cssText = saved[i]))
  return top
}

/**
 * Cieľ kotvy (skutočný `scrollY`, nie interný stav Lenisu). Poradie offsetu:
 * 1. `scroll-margin-top` cieľa — rovnako ho použije natívny skok bez JS / pri reduced motion
 *    (`#mapa` 90 px, `#rozvrh` nav − 40 px),
 * 2. sticky cieľ (kapitoly) dosadne na svoje `top` (0) — tam ho stránka aj tak prilepí a nav
 *    prekrýva len jeho horný padding; pri offsete navu by ho ďalšia kapitola prekryla,
 * 3. inak výška navu.
 */
export function anchorTop(el: Element): number {
  const style = getComputedStyle(el)
  const margin = parseFloat(style.scrollMarginTop) || 0
  const offset =
    margin > 0 ? margin : style.position === 'sticky' ? parseFloat(style.top) || 0 : navHeight()
  return flowTop(el) - offset
}

/** Skok na kotvu: cez Lenis (plynulo alebo `immediate`), bez neho natívne s rovnakým offsetom. */
export function scrollToAnchor(el: HTMLElement, lenis: Lenis | undefined, immediate: boolean) {
  const top = anchorTop(el)
  if (!lenis) {
    window.scrollTo({ top, behavior: 'instant' })
    return
  }
  // Rozmery stránky sa po navigácii zmenili skôr, než ich Lenis prepočíta (cieľ by orezal) a natívny
  // scroll tesne pred klikom (focus, scrollIntoView) ešte nemusel dobehnúť do Lenisu.
  lenis.resize()
  if (lenis.isScrolling !== 'smooth') {
    lenis.scrollTo(window.scrollY, { immediate: true, force: true })
  }
  lenis.scrollTo(top, { immediate, force: true })
}

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]'

/**
 * Natívny skok na kotvu presunie aj miesto, odkiaľ pokračuje Tab (skip link `#obsah`).
 * Pri skoku cez Lenis to treba urobiť ručne; dočasný `tabindex` zmizne pri blur.
 */
export function focusAnchor(el: HTMLElement) {
  if (!el.matches(FOCUSABLE)) {
    el.setAttribute('tabindex', '-1')
    el.setAttribute('data-anchor-focus', '')
    el.addEventListener(
      'blur',
      () => {
        el.removeAttribute('tabindex')
        el.removeAttribute('data-anchor-focus')
      },
      { once: true },
    )
  }
  el.focus({ preventScroll: true })
}

/** Klik na odkaz s kotvou na tej istej stránke (aj `Link` z next/link) → URL cieľa, inak null. */
export function samePageHash(event: MouseEvent): URL | null {
  if (event.defaultPrevented || event.button !== 0) return null
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  const link = (event.target as Element | null)?.closest?.('a[href]')
  if (!(link instanceof HTMLAnchorElement)) return null
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return null
  const url = new URL(link.href, window.location.href)
  const here = window.location
  if (url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search) {
    return null
  }
  return url.hash && url.hash !== '#' ? url : null
}
