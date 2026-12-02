'use client'

import React, { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'

import {
  buildHeroTimeline,
  canPinHero,
  HERO_PHONE,
  heroHeight,
  type HeroViewport,
  nextHeroViewport,
} from './hero'
import { MOTION_OK, useMotionEffect } from './runtime'

type Pin = { pinned: boolean; h: number }

type Props = {
  id?: string
  className: string
  'aria-label'?: string
  children: ReactNode
}

/**
 * `section.hero` s pripnutím a zoom-outom. Stage je CSS sticky (bez GSAP `pin`),
 * GSAP len scrubuje timeline na absolútnom scrolle 0–950 px.
 *
 * Pripnutie sa vyhodnotí hneď pri hydratácii (nečaká na GSAP), pri resize, zmene reduced motion
 * a raz po 900 ms. `data-pin` hovorí CSS, že kontrola prebehla — dovtedy home.css drží rozloženie
 * pripnutého stavu (inak by sa obsah pod hero po hydratácii posunul, CLS).
 */
export function HeroScroll({ className, children, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null)
  const [pin, setPin] = useState<Pin | null>(null)

  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const touch = window.matchMedia('(hover: none) and (pointer: coarse)')
    let vp: HeroViewport | null = null

    const check = () => {
      const el = document.scrollingElement ?? document.documentElement
      vp = nextHeroViewport(vp, { w: window.innerWidth, h: window.innerHeight }, touch.matches)
      const pinned = canPinHero({ V: vp.h, scrollHeight: el.scrollHeight, reduce: reduce.matches })
      const h = heroHeight(vp.h)
      setPin((prev) => (prev?.pinned === pinned && prev.h === h ? prev : { pinned, h }))
    }

    check()
    window.addEventListener('resize', check)
    reduce.addEventListener('change', check)
    const t = window.setTimeout(check, 900)
    return () => {
      window.removeEventListener('resize', check)
      reduce.removeEventListener('change', check)
      window.clearTimeout(t)
    }
  }, [])

  const pinned = pin?.pinned ?? false

  useMotionEffect(
    ({ gsap }) => {
      const root = ref.current
      if (!pinned || !root) return
      const mm = gsap.matchMedia()
      mm.add({ ok: MOTION_OK, phone: HERO_PHONE }, (c) => {
        if (!c.conditions!.ok) return
        buildHeroTimeline(gsap, root, !!c.conditions!.phone)
      })
    },
    [pinned],
  )

  return (
    <section
      ref={ref}
      {...rest}
      className={pinned ? `${className} is-pinned` : className}
      data-pin={pin ? (pinned ? 'on' : 'off') : undefined}
      style={pinned ? ({ '--heroH': `${pin!.h}px` } as CSSProperties) : undefined}
    >
      {children}
    </section>
  )
}
