'use client'

import {
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

type Props = {
  anchor: RefObject<HTMLElement | null>
  children: ReactNode
  label: string
  onClose: () => void
  /** Esc: zahodiť rozpísanú zmenu (predvolene ako `onClose`). */
  onCancel?: () => void
  /** Šírka panela; predvolene podľa bunky, najmenej 220 px. */
  width?: number
}

const GAP = 4
const EDGE = 8

/**
 * Plávajúci panel editora pri bunke. Je v `body` s `position: fixed`, lebo tabuľka Payloadu
 * je posuvná (`overflow: auto`) a panel v bunke by orezala. Pri posune ide za bunkou a zavrie
 * sa, až keď bunka zmizne z obrazovky. Zavrie ho aj klik mimo a Esc (bez toho, aby sa zavrel
 * aj peek); po Esc sa fokus vráti na bunku.
 */
export function CellPopover({ anchor, children, label, onClose, onCancel, width }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ top: number; left: number; width: number } | null>(
    null,
  )

  // Rodič posiela `onClose` / `onCancel` ako nové funkcie pri každom vykreslení; udalosti
  // efektov ich čítajú čerstvé bez opätovného viazania poslucháčov.
  const close = useEffectEvent(() => onClose())
  const cancel = useEffectEvent(() => {
    if (onCancel) onCancel()
    else onClose()
    anchor.current?.focus()
  })

  useLayoutEffect(() => {
    const el = anchor.current
    if (!el) return
    const place = (): boolean => {
      const rect = el.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) return false
      if (rect.right < 0 || rect.left > window.innerWidth) return false
      const w = Math.min(width ?? Math.max(220, rect.width), window.innerWidth - EDGE * 2)
      const left = Math.min(Math.max(EDGE, rect.left), window.innerWidth - w - EDGE)
      const height = ref.current?.offsetHeight ?? 0
      const below = rect.bottom + GAP
      const top =
        below + height > window.innerHeight - EDGE && rect.top - GAP - height > EDGE
          ? rect.top - GAP - height
          : below
      setPosition({ top, left, width: w })
      return true
    }
    place()
    let frame = 0
    const onMove = (event: Event) => {
      if (event.target instanceof Node && ref.current?.contains(event.target)) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!place()) close()
      })
    }
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [anchor, width])

  // Fokus dnu, až keď je panel umiestnený (skrytý prvok fokus neprijme); bez posunu stránky.
  const placed = position !== null
  useEffect(() => {
    if (!placed) return
    const first = ref.current?.querySelector<HTMLElement>(
      'input, [aria-selected="true"], button, [tabindex="0"]',
    )
    first?.focus({ preventScroll: true })
  }, [placed])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (ref.current?.contains(target) || anchor.current?.contains(target)) return
      close()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [anchor])

  return createPortal(
    <div
      ref={ref}
      className="kit-popover"
      role="dialog"
      aria-label={label}
      style={
        position
          ? { top: position.top, left: position.left, width: position.width }
          : { visibility: 'hidden', top: 0, left: 0 }
      }
    >
      {children}
    </div>,
    document.body,
  )
}

/**
 * Šípky hore/dole medzi možnosťami zoznamu (`[role="option"]`, v menu `menuitem`) v kontajneri;
 * Home/End na okraje. Vráti `true`, keď kláves spracovala.
 */
export const moveOptionFocus = (
  container: HTMLElement | null,
  key: string,
  role: 'option' | 'menuitem' = 'option',
): boolean => {
  if (!container || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return false
  const options = [...container.querySelectorAll<HTMLElement>(`[role="${role}"]`)]
  if (options.length === 0) return true
  const index = options.indexOf(document.activeElement as HTMLElement)
  const next =
    key === 'Home'
      ? 0
      : key === 'End'
        ? options.length - 1
        : key === 'ArrowDown'
          ? Math.min(options.length - 1, index + 1)
          : Math.max(0, index - 1)
  options[next]?.focus()
  return true
}
