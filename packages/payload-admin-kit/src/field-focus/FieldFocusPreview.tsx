'use client'

import { useEffect } from 'react'

import { prefersReducedMotion } from '../shared/browser'
import {
  FIELD_ATTR,
  FIELD_DOC_ATTR,
  type FieldFocusMessage,
  type FieldLabelMap,
  fieldSelector,
  isFieldPath,
  isTrustedMessage,
  MESSAGE,
  originOf,
  parseFieldMessage,
  schemaPathOf,
} from './protocol'

export type FieldFocusPreviewProps = {
  /** Origin adminu (rodičovské okno iframu). Iný origin správ sa ignoruje, na iný sa neposiela. */
  adminOrigin: string
  /** Farba rámika a štítku poľa, ktoré sa práve upravuje (predvolene akcent kitu). */
  accent?: string
  /** Text za názvom poľa v štítku. */
  labels?: Partial<FieldFocusPreviewLabels>
}

export type FieldFocusPreviewLabels = {
  /** Pole, ktoré má v admine fokus. */
  editing: string
  /** Text pod myšou. */
  hover: string
}

const DEFAULT_LABELS: FieldFocusPreviewLabels = {
  editing: 'práve upravuješ',
  hover: 'klikni a uprav',
}

const DEFAULT_ACCENT = '#2f5bea'
/** Text pod myšou: neutrálny prerušovaný rámik a tmavý štítok (web je vždy svetlý). */
const HOVER_LINE = '#8a8a82'
const HOVER_TAG = '#45453f'
const FONT_FAMILY = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
/** Rámik od textu, čiara a zaoblenie. */
const FRAME = {
  active: { gap: 6, border: 2, radius: 6 },
  hover: { gap: 3, border: 1.5, radius: 4 },
} as const

type Kind = keyof typeof FRAME
type Box = { root: HTMLDivElement; tag: HTMLSpanElement }

const makeBox = (): Box => {
  const root = document.createElement('div')
  Object.assign(root.style, {
    position: 'fixed',
    boxSizing: 'border-box',
    pointerEvents: 'none',
  } satisfies Partial<CSSStyleDeclaration>)
  const tag = document.createElement('span')
  Object.assign(tag.style, {
    position: 'absolute',
    fontFamily: FONT_FAMILY,
    fontWeight: '600',
    lineHeight: '1.3',
    letterSpacing: '0',
    textTransform: 'none',
    color: '#fff',
    whiteSpace: 'nowrap',
  } satisfies Partial<CSSStyleDeclaration>)
  root.append(tag)
  return { root, tag }
}

const inViewport = (rect: DOMRect) => rect.bottom > 0 && rect.top < window.innerHeight

/**
 * Plocha textu. Obal s `display: contents` (napr. rich text bez vlastného kontajnera) nemá
 * box → zjednotenie plôch jeho potomkov.
 */
const rectOf = (el: Element): DOMRect => {
  if (getComputedStyle(el).display !== 'contents') return el.getBoundingClientRect()
  let top = Infinity
  let left = Infinity
  let right = -Infinity
  let bottom = -Infinity
  for (const child of Array.from(el.children)) {
    const r = rectOf(child)
    if (r.width === 0 && r.height === 0) continue
    top = Math.min(top, r.top)
    left = Math.min(left, r.left)
    right = Math.max(right, r.right)
    bottom = Math.max(bottom, r.bottom)
  }
  return top === Infinity ? new DOMRect() : new DOMRect(left, top, right - left, bottom - top)
}

/**
 * Skript webu v živom náhľade adminu (A5, len v draft móde a v iframe): texty s `data-field`
 * upravovaného dokumentu dostanú pri hoveri rámik so štítkom poľa, klik pošle adminu
 * `kit:focus-field`. Fokus poľa v admine (`kit:highlight-field`) ukáže plný rámik.
 * Mimo iframu alebo bez platného originu adminu nerobí nič. ⌘/Ctrl/Alt/Shift + klik = bežný klik.
 */
export function FieldFocusPreview({
  adminOrigin,
  accent = DEFAULT_ACCENT,
  labels,
}: FieldFocusPreviewProps) {
  const editing = labels?.editing ?? DEFAULT_LABELS.editing
  const hoverText = labels?.hover ?? DEFAULT_LABELS.hover
  useEffect(() => {
    const origin = originOf(adminOrigin)
    if (!origin || window.parent === window) return
    const parent = window.parent
    const post = (message: FieldFocusMessage) => parent.postMessage(message, origin)

    let doc: string | null = null
    let labels: FieldLabelMap = {}
    let hovered: HTMLElement | null = null
    let active: string | null = null
    let count = -1
    // Admin zmenšuje iframe (web v šírke zariadenia v menšej ploche) → rozmery rámika a štítku
    // sa delia mierkou, aby na obrazovke mali veľkosť z boardu.
    let scale = 1
    const px = (value: number) => `${value / scale}px`

    const layer = document.createElement('div')
    layer.setAttribute('aria-hidden', 'true')
    layer.dataset.kitFieldFocus = ''
    Object.assign(layer.style, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '2147483647',
    } satisfies Partial<CSSStyleDeclaration>)
    const style = document.createElement('style')
    document.head.append(style)
    document.body.append(layer)
    const pool: Box[] = []

    const all = () => (doc ? fieldSelector(doc, null, CSS.escape) : null)
    const pathOf = (el: Element) => el.getAttribute(FIELD_ATTR) ?? ''
    const labelOf = (el: Element) => labels[schemaPathOf(pathOf(el))] ?? pathOf(el)
    const targetOf = (node: EventTarget | null): HTMLElement | null => {
      const selector = all()
      if (!selector || !(node instanceof Element)) return null
      const el = node.closest<HTMLElement>(selector)
      return el && isFieldPath(pathOf(el)) && el.getAttribute(FIELD_DOC_ATTR) === doc ? el : null
    }
    const activeElements = () =>
      doc && active
        ? Array.from(document.querySelectorAll<HTMLElement>(fieldSelector(doc, active, CSS.escape)))
        : []

    let frame = 0
    const draw = () => {
      frame = 0
      const shown: { el: HTMLElement; kind: Kind }[] = activeElements().map((el) => ({
        el,
        kind: 'active',
      }))
      if (hovered && !hovered.isConnected) hovered = null
      if (hovered && !shown.some(({ el }) => el === hovered))
        shown.push({ el: hovered, kind: 'hover' })

      let used = 0
      for (const { el, kind } of shown) {
        const rect = rectOf(el)
        if (rect.width === 0 && rect.height === 0) continue
        const box = (pool[used] ??= makeBox())
        used++
        if (!box.root.isConnected) layer.append(box.root)
        const { gap, border, radius } = FRAME[kind]
        const isActive = kind === 'active'
        const pad = (gap + border) / scale
        Object.assign(box.root.style, {
          display: 'block',
          left: `${rect.left - pad}px`,
          top: `${rect.top - pad}px`,
          width: `${rect.width + pad * 2}px`,
          height: `${rect.height + pad * 2}px`,
          borderWidth: px(border),
          borderRadius: px(radius),
          borderStyle: isActive ? 'solid' : 'dashed',
          borderColor: isActive ? accent : HOVER_LINE,
        })
        box.tag.textContent = `${labelOf(el)} · ${isActive ? editing : hoverText}`
        // Štítok nad rámikom (upravované vľavo, pod myšou vpravo); pri hornom okraji okna vnútri.
        const inside = rect.top - pad < 26 / scale
        Object.assign(box.tag.style, {
          fontSize: px(11),
          padding: `${px(2)} ${px(7)}`,
          borderRadius: isActive && !inside ? `${px(5)} ${px(5)} ${px(5)} 0` : px(5),
          background: isActive ? accent : HOVER_TAG,
          left: isActive ? px(-border) : '',
          right: isActive ? '' : px(0),
          top: inside ? px(border) : px(-24),
        })
      }
      for (const box of pool.slice(used)) box.root.style.display = 'none'
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    const reportTargets = () => {
      const selector = all()
      if (!doc || !selector) return
      const next = document.querySelectorAll(selector).length
      if (next === count) return
      count = next
      post({ type: MESSAGE.targets, doc, count })
    }

    const activate = (nextDoc: string, nextLabels: FieldLabelMap) => {
      doc = nextDoc
      labels = nextLabels
      count = -1
      hovered = null
      active = null
      // Hodnota je overená (`isFieldDoc`) a escapovaná; do CSS ide len selektor.
      style.textContent = `${all()}{cursor:pointer}`
      reportTargets()
      schedule()
    }

    const onMessage = (event: MessageEvent) => {
      if (!isTrustedMessage(event, { origin, source: parent })) return
      const message = parseFieldMessage(event.data)
      if (!message) return
      if (message.type === MESSAGE.init) activate(message.doc, message.labels)
      if (message.type === MESSAGE.view && message.scale !== scale) {
        scale = message.scale
        schedule()
      }
      if (message.type === MESSAGE.highlight && message.doc === doc) {
        const changed = message.path !== active
        active = message.path
        const first = activeElements()[0]
        if (changed && first && !inViewport(rectOf(first))) {
          // Obal `display: contents` sa rolovať nedá, roluje sa na jeho prvý prvok.
          const target =
            getComputedStyle(first).display === 'contents'
              ? (first.firstElementChild ?? first)
              : first
          target.scrollIntoView({
            block: 'center',
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          })
        }
        schedule()
      }
    }

    const onOver = (event: PointerEvent) => {
      const next = targetOf(event.target)
      if (next === hovered) return
      hovered = next
      schedule()
    }
    const onOut = (event: PointerEvent) => {
      if (event.relatedTarget) return
      hovered = null
      schedule()
    }
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
        return
      }
      const el = targetOf(event.target)
      if (!el || !doc) return
      // V náhľade klik na text upravuje, nenaviguje (odkazy, tlačidlá, `<summary>`).
      event.preventDefault()
      event.stopPropagation()
      post({ type: MESSAGE.focus, doc, path: pathOf(el) })
    }

    // Po uložení sa stránka prerenderuje (`router.refresh`): prepočítaj klikateľné texty
    // a prekresli rámik (text sa mohol posunúť).
    let recount: ReturnType<typeof setTimeout> | undefined
    const observer = new MutationObserver(() => {
      schedule()
      clearTimeout(recount)
      recount = setTimeout(reportTargets, 250)
    })
    observer.observe(document.body, { childList: true, subtree: true })

    // Rámik sa prekreslí len pri udalosti, ktorá môže text posunúť (rolovanie aj vo vnútri
    // prvkov, zmena okna, koniec CSS prechodu), nie v slučke každú snímku.
    const moveEvents = ['scroll', 'resize', 'transitionend', 'animationend'] as const
    for (const name of moveEvents) {
      window.addEventListener(name, schedule, { capture: true, passive: true })
    }

    window.addEventListener('message', onMessage)
    document.addEventListener('pointerover', onOver)
    document.addEventListener('pointerout', onOut)
    document.addEventListener('click', onClick, true)
    post({ type: MESSAGE.ready })

    return () => {
      for (const name of moveEvents) {
        window.removeEventListener(name, schedule, { capture: true })
      }
      window.removeEventListener('message', onMessage)
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerout', onOut)
      document.removeEventListener('click', onClick, true)
      observer.disconnect()
      clearTimeout(recount)
      if (frame) cancelAnimationFrame(frame)
      layer.remove()
      style.remove()
    }
  }, [adminOrigin, accent, editing, hoverText])

  return null
}
