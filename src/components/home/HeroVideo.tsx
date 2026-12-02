'use client'

import React, { useEffect, useRef, useState } from 'react'

type Props = {
  src: string | null | undefined
  label: string | undefined
}

/** Šetrenie dát (Data Saver, `Save-Data`) — zatiaľ len Chromium; inde `undefined` → video ide. */
const saveData = (): boolean =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true

/**
 * Video v hero nad posterom. Poster je samostatný `<img>` so `srcset` (LCP obrázok,
 * `Hero`), video je priehľadné a ukáže sa až pri prvom prehranom snímku (`is-playing`). `src` sa
 * nastaví až po prvom vykreslení (v idle čase). Pri `prefers-reduced-motion` alebo zapnutom
 * šetrení dát sa video (~4 MB) nenačíta ani nespustí — ostane poster.
 */
export function HeroVideo({ src, label }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const video = ref.current
    if (!video || !src) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || saveData()) return

    const start = () => {
      // React nastavuje `muted` len ako vlastnosť; autoplay bez zvuku vyžaduje oboje.
      video.muted = true
      video.src = src
      video.play().catch(() => {})
    }
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(start, { timeout: 2000 })
      return () => window.cancelIdleCallback(id)
    }
    const t = window.setTimeout(start, 1)
    return () => window.clearTimeout(t)
  }, [src])

  return (
    <video
      ref={ref}
      className={`hero-img hero-video${playing ? ' is-playing' : ''}`}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      onPlaying={() => setPlaying(true)}
    />
  )
}
