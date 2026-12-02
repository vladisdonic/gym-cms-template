'use client'

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'

import { clampPercent, focalFromPoint, focalStep } from './model'

type Props = {
  src: string
  initial: { x: number; y: number }
  label: string
  valueText: (x: number, y: number) => string
  describedBy: string
  onCommit: (x: number, y: number) => void
}

/** Pauza po poslednej šípke, kým sa bod záujmu uloží. */
const KEY_COMMIT_MS = 500

/**
 * Obrázok s bodom záujmu. Klik alebo ťahanie po obrázku ho presunie a po
 * pustení uloží; klávesnica: fokus na bode, šípky po 1 %, so Shiftom po 10 %.
 */
export function MediaFocal({ src, initial, label, valueText, describedBy, onCommit }: Props) {
  const [point, setPoint] = useState(initial)
  const frame = useRef<HTMLSpanElement>(null)
  const dragging = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const move = (event: PointerEvent<HTMLSpanElement>) => {
    const rect = frame.current?.getBoundingClientRect()
    if (rect) setPoint(focalFromPoint(rect, event.clientX, event.clientY))
  }

  const onPointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    dragging.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    frame.current?.querySelector<HTMLElement>('.kit-media-focal__handle')?.focus()
    move(event)
  }

  const onPointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    if (dragging.current) move(event)
  }

  const onPointerUp = (event: PointerEvent<HTMLSpanElement>) => {
    if (!dragging.current) return
    dragging.current = false
    event.currentTarget.releasePointerCapture(event.pointerId)
    const rect = frame.current?.getBoundingClientRect()
    const next = rect ? focalFromPoint(rect, event.clientX, event.clientY) : point
    setPoint(next)
    onCommit(next.x, next.y)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = focalStep(event.key, event.shiftKey)
    if (!step) return
    event.preventDefault()
    const next = {
      x: clampPercent(point.x + step[0]),
      y: clampPercent(point.y + step[1]),
    }
    setPoint(next)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => onCommit(next.x, next.y), KEY_COMMIT_MS)
  }

  return (
    <span
      ref={frame}
      className="kit-media-focal"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragging.current = false
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie */}
      <img className="kit-media-focal__image" src={src} alt="" draggable={false} />
      <button
        type="button"
        className="kit-media-focal__handle"
        style={{ left: `${point.x}%`, top: `${point.y}%` }}
        aria-label={`${label}: ${valueText(point.x, point.y)}`}
        aria-describedby={describedBy}
        onKeyDown={onKeyDown}
      >
        <span className="kit-media-focal__dot" aria-hidden="true" />
      </button>
    </span>
  )
}
