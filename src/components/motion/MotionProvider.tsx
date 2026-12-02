'use client'

import type Lenis from 'lenis'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

import { SCROLL_LOCK_CLASS } from '@/components/layout/MobileMenu'

import { focusAnchor, hashTarget, samePageHash, scrollToAnchor } from './anchors'
import { LENIS_OPTIONS } from './lenis'
import { setupReveals } from './reveal'
import { MOTION_OK, type MotionApi, useMotion } from './runtime'

/** Ako dlho po navigácii na kotvu ju dorovnávať, ak sa nad ňou ešte mení layout (fonty, hero). */
const HASH_SETTLE_MS = 2000
const REFRESH_DEBOUNCE_MS = 150

declare global {
  interface Window {
    /** Len v dev — e2e test porovnáva `st.start/end` s výpočtom z 6.2. */
    __ggMotion?: { api: MotionApi; lenis?: Lenis }
  }
}

/**
 * Motion engine: Lenis (`ReactLenis root`, poháňaný `gsap.ticker`) + ScrollTrigger efekty
 * `develop`/`rise`/`.loop`/`.tick`. GSAP sa načíta až po hydratácii; pri `prefers-reduced-motion:
 * reduce` sa nespustí ani Lenis, ani tweeny a ostáva koncový stav z CSS.
 * Rozhranie: `useMotionEffect`/`useMotion` z `./runtime`.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const api = useMotion()
  const pathname = usePathname()
  const [lenis, setLenis] = useState<Lenis | undefined>(undefined)
  const lenisRef = useRef<Lenis | undefined>(undefined)
  const pendingHash = useRef<{ el: HTMLElement; until: number } | null>(null)

  // Lenis žije len vo vetve no-preference (zmena nastavenia za behu ho vypne / zapne). Načíta sa
  // dynamicky spolu s GSAP (mimo prvotného bundla).
  useEffect(() => {
    if (!api) return
    const mm = api.gsap.matchMedia()
    mm.add(MOTION_OK, () => {
      let alive = true
      let instance: Lenis | undefined
      void import('lenis').then(({ default: LenisClass }) => {
        if (!alive) return
        instance = new LenisClass(LENIS_OPTIONS)
        setLenis(instance)
      })
      return () => {
        alive = false
        instance?.destroy()
        setLenis(undefined)
      }
    })
    return () => mm.revert()
  }, [api])

  // gsap.ticker → lenis.raf, scroll → ScrollTrigger.update, zámok scrollu mobilného menu.
  useEffect(() => {
    if (!api || !lenis) return
    const { gsap, ScrollTrigger } = api
    lenisRef.current = lenis
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    const offScroll = lenis.on('scroll', ScrollTrigger.update)
    const root = document.documentElement
    const syncLock = () => {
      if (root.classList.contains(SCROLL_LOCK_CLASS)) lenis.stop()
      else lenis.start()
    }
    syncLock()
    const lock = new MutationObserver(syncLock)
    lock.observe(root, { attributes: true, attributeFilter: ['class'] })
    if (process.env.NODE_ENV !== 'production') window.__ggMotion = { api, lenis }
    return () => {
      lock.disconnect()
      offScroll()
      gsap.ticker.remove(tick)
      lenisRef.current = undefined
      if (window.__ggMotion?.lenis === lenis) window.__ggMotion = { api }
    }
  }, [api, lenis])

  // Efekty pre aktuálnu stránku; pri zmene route sa staré revertnú a nájdu sa nové prvky.
  useEffect(() => {
    if (!api) return
    if (process.env.NODE_ENV !== 'production') window.__ggMotion ??= { api }
    const markers =
      process.env.NODE_ENV !== 'production' &&
      new URLSearchParams(window.location.search).has('markers')
    const mm = api.gsap.matchMedia()
    mm.add(MOTION_OK, () => setupReveals(api, { markers }))
    return () => mm.revert()
  }, [api, pathname])

  // refresh(): po načítaní fontov a pri každej zmene výšky obsahu (filter blogu, taby, obrázky,
  // pripnutie hero) — debounce. Resize okna rieši ScrollTrigger sám (ignoreMobileResize).
  useEffect(() => {
    if (!api) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const settleHash = () => {
      const pending = pendingHash.current
      if (!pending) return
      if (Date.now() > pending.until || !pending.el.isConnected) pendingHash.current = null
      else scrollToAnchor(pending.el, lenisRef.current, true)
    }
    const refresh = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        settleHash()
        api.ScrollTrigger.refresh()
      }, REFRESH_DEBOUNCE_MS)
    }
    const resize = new ResizeObserver(refresh)
    resize.observe(document.body)
    void document.fonts?.ready.then(refresh)
    // Používateľ scrolluje sám → kotvu už nedorovnávať.
    const cancelHash = () => (pendingHash.current = null)
    const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    inputs.forEach((type) => window.addEventListener(type, cancelHash, { passive: true }))
    return () => {
      clearTimeout(timer)
      resize.disconnect()
      inputs.forEach((type) => window.removeEventListener(type, cancelHash))
    }
  }, [api])

  // Kotvy na tej istej stránke cez Lenis (capture fáza → pred next/link). Bez Lenisu natívne.
  useEffect(() => {
    if (!lenis) return
    const onClick = (event: MouseEvent) => {
      const url = samePageHash(event)
      const el = url && hashTarget(url.hash)
      if (!url || !el) return
      event.preventDefault()
      if (url.hash !== window.location.hash) {
        window.history.pushState(window.history.state, '', url.hash)
      }
      const go = () => {
        scrollToAnchor(el, lenis, false)
        focusAnchor(el)
      }
      // Odkaz v otvorenom menu: menu sa zavrie a Lenis sa rozbehne až po tomto kliku.
      if (document.documentElement.classList.contains(SCROLL_LOCK_CLASS)) requestAnimationFrame(go)
      else go()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [lenis])

  // Zmena route: na začiatok (Lenis by inak doťahoval starú pozíciu), s kotvou (`/#mapa`) na ňu.
  // Späť/vpred necháva obnovenie pozície na prehliadači.
  const first = useRef(true)
  const popped = useRef(false)
  useEffect(() => {
    const onPop = () => (popped.current = true)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    const el = hashTarget(window.location.hash)
    if (el) pendingHash.current = { el, until: Date.now() + HASH_SETTLE_MS }
    if (first.current) {
      first.current = false // prvé načítanie: na kotvu skočil prehliadač, dorovná ju settleHash
      return
    }
    const wasPop = popped.current
    popped.current = false
    const current = lenisRef.current
    if (el) scrollToAnchor(el, current, true)
    else if (!wasPop && current) {
      current.resize()
      current.scrollTo(0, { immediate: true, force: true })
    }
  }, [pathname])

  return children
}
