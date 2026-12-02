'use client'

import { type DependencyList, useEffect, useState } from 'react'

import { registerEases } from './eases'

type Gsap = typeof import('gsap').gsap
type ScrollTriggerStatic = typeof import('gsap/ScrollTrigger').ScrollTrigger
type CustomEaseStatic = typeof import('gsap/CustomEase').CustomEase

export type MotionApi = {
  gsap: Gsap
  ScrollTrigger: ScrollTriggerStatic
  CustomEase: CustomEaseStatic
}

/** Vetva `gsap.matchMedia()`, v ktorej beží Lenis a všetky tweeny. */
export const MOTION_OK = '(prefers-reduced-motion: no-preference)'

let loading: Promise<MotionApi> | null = null
let loaded: MotionApi | null = null

/**
 * GSAP sa načíta dynamicky až po hydratácii (nebrzdí prvé vykreslenie). Jediný zdieľaný sľub —
 * pluginy, easingy `gg`/`map` a globálna konfigurácia sa nastavia práve raz.
 */
export function loadMotion(): Promise<MotionApi> {
  loading ??= Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('gsap/CustomEase'),
  ]).then(([{ gsap }, { ScrollTrigger }, { CustomEase }]) => {
    gsap.registerPlugin(ScrollTrigger, CustomEase)
    registerEases(CustomEase)
    gsap.ticker.lagSmoothing(0)
    ScrollTrigger.config({ ignoreMobileResize: true })
    loaded = { gsap, ScrollTrigger, CustomEase }
    return loaded
  })
  return loading
}

/** GSAP API po načítaní, dovtedy `null`. */
export function useMotion(): MotionApi | null {
  const [api, setApi] = useState<MotionApi | null>(loaded)
  useEffect(() => {
    if (api) return
    let alive = true
    void loadMotion().then((m) => alive && setApi(m))
    return () => {
      alive = false
    }
  }, [api])
  return api
}

/**
 * Spustí `setup` po načítaní GSAP v `gsap.context()`; pri zmene `deps` / unmount sa všetko
 * revertne (tweeny, ScrollTriggery, `matchMedia` vetvy vytvorené vo vnútri) a zavolá sa
 * vrátený cleanup. Reduced motion si rieši `setup` cez `gsap.matchMedia()` a `MOTION_OK`.
 */
export function useMotionEffect(
  setup: (api: MotionApi) => void | (() => void),
  deps: DependencyList,
): void {
  const api = useMotion()
  useEffect(() => {
    if (!api) return
    let cleanup: void | (() => void)
    const ctx = api.gsap.context(() => {
      cleanup = setup(api)
    })
    return () => {
      cleanup?.()
      ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps určuje volajúci
  }, [api, ...deps])
}
