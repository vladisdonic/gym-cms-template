'use client'

import { preload, type PreloadOptions } from 'react-dom'

/**
 * `<link rel=preload>` len pre stránku, ktorá sa práve vykresľuje. Pri SSR ho React dá do
 * `<head>`, pri klientskej navigácii sa pridá pri vykreslení.
 *
 * Prečo klientsky komponent: `preload()` aj `<link rel=preload>` v server komponente idú v RSC
 * payloade ako hint a Next ich použije už pri **prefetchi** odkazu — úvod prednačítaný z navu
 * by tak na každej stránke sťahoval aj poster a kurzívu úvodu (zmerané v Lighthouse). Klientsky
 * komponent je v prefetchi len referencia, kým sa stránka naozaj nezobrazí.
 */
export function Preload({ href, ...options }: PreloadOptions & { href: string }) {
  preload(href, options)
  return null
}
