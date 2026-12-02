'use client'

import React from 'react'

import { HOME_MID } from '@/lib/copy'

/**
 * Krok šípok = šírka položky + skutočný `gap` zoznamu (návrh mal napevno +28 px, na mobile
 * je gap 18 px). Bez položiek posun o šírku zoznamu.
 */
export const timelineStep = (list: HTMLElement): number => {
  const item = list.firstElementChild as HTMLElement | null
  if (!item) return list.clientWidth
  const gap = parseFloat(getComputedStyle(list).columnGap) || 0
  return item.getBoundingClientRect().width + gap
}

const scrollTimeline = (id: string, dir: -1 | 1) => {
  const list = document.getElementById(id)
  if (!list) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  list.scrollBy({ left: dir * timelineStep(list), behavior: reduce ? 'auto' : 'smooth' })
}

const Chevron = ({ d }: { d: string }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
)

/** Šípky `.tl-arrows` časovej osi. */
export function TimelineArrows({ listId }: { listId: string }) {
  const t = HOME_MID.timeline
  return (
    <div className="tl-arrows" role="group" aria-label={t.arrows}>
      <button
        type="button"
        className="arrow"
        aria-label={t.prev}
        aria-controls={listId}
        onClick={() => scrollTimeline(listId, -1)}
      >
        <Chevron d="M15 5l-7 7 7 7" />
      </button>
      <button
        type="button"
        className="arrow"
        aria-label={t.next}
        aria-controls={listId}
        onClick={() => scrollTimeline(listId, 1)}
      >
        <Chevron d="M9 5l7 7-7 7" />
      </button>
    </div>
  )
}
