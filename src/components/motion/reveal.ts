import type { MotionApi } from './runtime'
import { VIEW_RANGES, type ViewRange, viewScroll } from './viewRange'

/**
 * Scroll-viazané efekty z gg.css r. 150–153 / 163–165 (tabuľka 6.3). Engine si prvky nájde v DOM
 * sám, komponenty nesú len `data-anim` alebo triedy návrhu (`svg.loop`, `.tick`).
 */
export const REVEAL_TARGETS = {
  develop: '[data-anim="develop"]',
  rise: '[data-anim="rise"]',
  loop: 'svg.loop',
  tick: '.tick',
} as const

export type RevealEffect = keyof typeof REVEAL_TARGETS

/**
 * Prvok v rozbehnutom efekte (0 < p < 1 alebo pred ním) nesie `data-motion` — motion.css mu
 * vypne CSS prechody, aby scrub nemal oneskorenie (CSS animácie návrhu prechody nemajú).
 */
export const ACTIVE_ATTR = 'data-motion'

const DEVELOP_FROM = { brightness: 3.2, contrast: 0.28, blur: 5 }
const RISE_Y = 46

type Renderer = { props: readonly string[]; render: (p: number) => void }

const mix = (from: number, to: number, p: number) => from + (to - from) * p
const round = (n: number) => Math.round(n * 1e4) / 1e4

/** Výška prvku bez transformácií (HTML) alebo jeho rámu (SVG). */
export function boxHeight(el: Element): number {
  return el instanceof HTMLElement ? el.offsetHeight : el.getBoundingClientRect().height
}

/**
 * Horná hrana prvku v dokumente podľa layoutu — bez transformácií (rise posun, pootočenie `.tick`
 * a rámov), rovnako ako CSS view(). ScrollTrigger by inak meral bounding box.
 */
export function docTop(el: Element): number {
  if (!(el instanceof HTMLElement)) {
    const host = el.parentElement
    if (!host) return el.getBoundingClientRect().top + window.scrollY
    return docTop(host) + el.getBoundingClientRect().top - host.getBoundingClientRect().top
  }
  let top = 0
  for (let e: HTMLElement | null = el; e;) {
    const parent = e.offsetParent as HTMLElement | null
    top += e.offsetTop + (parent?.clientTop ?? 0)
    e = parent
  }
  return top
}

/**
 * Develop končí na podkladovej hodnote CSS (`@keyframes develop` má len `from`): hárok má
 * `filter: brightness(.82)`, ostatné fotky `none` → 1.
 */
function cssBrightness(el: HTMLElement): number {
  const match = /brightness\(([\d.]+)\)/.exec(getComputedStyle(el).filter)
  return match ? Number(match[1]) : 1
}

function renderer(effect: RevealEffect, el: HTMLElement | SVGElement): Renderer {
  switch (effect) {
    case 'develop': {
      const to = cssBrightness(el as HTMLElement)
      return {
        props: ['filter'],
        render: (p) => {
          el.style.filter =
            `brightness(${round(mix(DEVELOP_FROM.brightness, to, p))}) ` +
            `contrast(${round(mix(DEVELOP_FROM.contrast, 1, p))}) ` +
            `blur(${round(mix(DEVELOP_FROM.blur, 0, p))}px)`
        },
      }
    }
    case 'rise':
      // `translate` namiesto `transform` — neprebije hover/tilt transformácie z CSS.
      return {
        props: ['opacity', 'translate'],
        render: (p) => {
          el.style.opacity = String(round(p))
          el.style.translate = `0 ${round(RISE_Y * (1 - p))}px`
        },
      }
    case 'loop': {
      const paths = Array.from(el.querySelectorAll<SVGPathElement>('path'))
      return {
        props: ['stroke-dashoffset'],
        render: (p) =>
          paths.forEach((path) => (path.style.strokeDashoffset = String(round(1 - p)))),
      }
    }
    case 'tick':
      return { props: ['opacity'], render: (p) => (el.style.opacity = String(round(p))) }
  }
}

function styled(effect: RevealEffect, el: HTMLElement | SVGElement): (HTMLElement | SVGElement)[] {
  return effect === 'loop' ? Array.from(el.querySelectorAll<SVGPathElement>('path')) : [el]
}

/**
 * Sticky predkovia (kapitoly, stĺpec poriadku) by pri `refresh()` v strede stránky namerali
 * prilepenú pozíciu. Počas merania ich dočasne odlepíme (relative bez posunu = prirodzená
 * pozícia v toku, absolútne deti ostávajú) — CSS view() počíta s rovnakou pozíciou, lebo
 * entry rozsah všetkých efektov skončí skôr, než sa prvok prilepí.
 */
function stickyAncestors(elements: Element[]): HTMLElement[] {
  const found = new Set<HTMLElement>()
  for (const el of elements) {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).position === 'sticky') found.add(a)
    }
  }
  return [...found]
}

export type RevealOptions = { root?: ParentNode; markers?: boolean }

/**
 * Vytvorí ScrollTriggery pre všetky efekty. Volá sa vo vetve `MOTION_OK` `gsap.matchMedia()`;
 * vrátený cleanup zmaže inline štýly (ScrollTriggery revertne matchMedia).
 * Bez JS / pred hydratáciou / pri reduced motion ostáva všetko v koncovom stave z CSS.
 */
export function setupReveals(
  { ScrollTrigger }: MotionApi,
  { root = document, markers = false }: RevealOptions = {},
): () => void {
  const items: { els: (HTMLElement | SVGElement)[]; props: readonly string[]; host: Element }[] = []

  const apply = (
    host: Element,
    els: (HTMLElement | SVGElement)[],
    { props, render }: Renderer,
    p: number,
  ) => {
    if (p >= 1) {
      if (!host.hasAttribute(ACTIVE_ATTR)) return
      els.forEach((e) => props.forEach((prop) => e.style.removeProperty(prop)))
      // Koncový stav sa musí prepočítať ešte s vypnutými prechodmi, inak by CSS `transition`
      // (napr. filter .6s na hárku) doťahovala hodnotu po rýchlom preskočení rozsahu.
      if (els[0]) void getComputedStyle(els[0]).opacity
      host.removeAttribute(ACTIVE_ATTR)
    } else {
      host.setAttribute(ACTIVE_ATTR, '')
      render(p)
    }
  }

  const triggers: Element[] = []
  for (const effect of Object.keys(REVEAL_TARGETS) as RevealEffect[]) {
    const range: ViewRange = VIEW_RANGES[effect]
    root.querySelectorAll<HTMLElement | SVGElement>(REVEAL_TARGETS[effect]).forEach((el) => {
      const r = renderer(effect, el)
      const els = styled(effect, el)
      items.push({ els, props: r.props, host: el })
      triggers.push(el)
      const st = ScrollTrigger.create({
        trigger: el,
        start: () => viewScroll(range[0], docTop(el), boxHeight(el), window.innerHeight),
        end: () => viewScroll(range[1], docTop(el), boxHeight(el), window.innerHeight),
        markers,
        onUpdate: (self) => apply(el, els, r, self.progress),
        onRefresh: (self) => apply(el, els, r, self.progress),
      })
      st.vars.id = effect
      apply(el, els, r, st.progress)
    })
  }

  const sticky = stickyAncestors(triggers)
  const saved = new Map<HTMLElement, string>()
  const beforeMeasure = () => {
    sticky.forEach((el) => {
      saved.set(el, el.style.cssText)
      el.style.position = 'relative'
      el.style.inset = 'auto'
    })
  }
  const afterMeasure = () => {
    saved.forEach((css, el) => (el.style.cssText = css))
    saved.clear()
  }
  ScrollTrigger.addEventListener('refreshInit', beforeMeasure)
  ScrollTrigger.addEventListener('refresh', afterMeasure)
  // ScrollTrigger.create() meria hneď, bez odlepenia sticky predkov — globálny refresh to opraví.
  ScrollTrigger.refresh()

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', beforeMeasure)
    ScrollTrigger.removeEventListener('refresh', afterMeasure)
    afterMeasure()
    for (const { els, props, host } of items) {
      els.forEach((e) => props.forEach((prop) => e.style.removeProperty(prop)))
      host.removeAttribute(ACTIVE_ATTR)
    }
  }
}
