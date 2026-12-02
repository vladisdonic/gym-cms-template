'use client'

import { type ReactNode, useEffect } from 'react'

/** Doba doznievania (ms) = `--dur-modal` z návrhu (dialóg: 250 ms). */
export const MODAL_EXIT_MS = 250

/** Dialógy Payloadu, ktoré kit prestyloval (states.css); drawery a ostatné modály sa neanimujú. */
export const EXIT_DIALOG_SELECTOR =
  '.confirmation-modal, .document-locked, .document-take-over, .document-stale-data'

/** Prehrá doznievanie kópie odpojeného dialógu v jeho kontajneri. */
const playExit = (dialog: HTMLElement, container: Node) => {
  const ghost = dialog.cloneNode(true) as HTMLElement
  ghost.removeAttribute('id')
  // Prechodové triedy @faceless-ui (--appear, --enter …) by prebili náš opacity.
  for (const cls of [...ghost.classList]) {
    if (/--(appear|enter|exit)/.test(cls)) ghost.classList.remove(cls)
  }
  for (const el of ghost.querySelectorAll('[id]')) el.removeAttribute('id')
  ghost.setAttribute('inert', '')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.classList.add('kit-modal-exit')
  container.appendChild(ghost)
  // Vynútený reflow: prechod sa spustí aj bez vykreslenia snímky (skrytý panel, rAF stojí).
  void ghost.offsetWidth
  ghost.classList.add('kit-modal-exit--active')
  window.setTimeout(() => ghost.remove(), MODAL_EXIT_MS + 60)
}

/**
 * Provider: dialógy Payloadu (@faceless-ui/modal s `transTime: 0`) sa po zatvorení odpoja z DOM
 * hneď (kontajner `.payload__modal-container` v `<body>` ostáva), takže CSS ich nemá z čoho nechať
 * doznieť. Pri odpojení preto do kontajnera vložíme neinteraktívnu kópiu (`inert`, bez `id`),
 * ktorá sa 250 ms prelieva do priehľadnosti a odíde (`.kit-modal-exit` v states.css).
 * návrhu: „Odchádzajú rovnakou cestou, ako prišli.“ Pri obmedzenom pohybe sa nerobí nič.
 * Pozorujeme len deti <body> a deti kontajnera (nie celý strom), aby písanie v editore nič nestálo.
 */
export function ModalExit({ children }: { children?: ReactNode }) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const watched = new Map<Element, MutationObserver>()
    const watch = (container: Element) => {
      if (watched.has(container)) return
      const observer = new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.removedNodes) {
            // Odchádzajúca kópia (`.kit-modal-exit`) má triedy dialógu → bez tejto kontroly by jej odpojenie spustilo ďalšiu kópiu dookola.
            if (
              node instanceof HTMLElement &&
              !node.classList.contains('kit-modal-exit') &&
              node.matches(EXIT_DIALOG_SELECTOR)
            ) {
              playExit(node, record.target)
            }
          }
        }
      })
      observer.observe(container, { childList: true })
      watched.set(container, observer)
    }
    const scan = () => {
      for (const container of document.body.querySelectorAll(
        ':scope > .payload__modal-container',
      )) {
        watch(container)
      }
      for (const [container, observer] of watched) {
        if (!container.isConnected) {
          observer.disconnect()
          watched.delete(container)
        }
      }
    }
    scan()
    const bodyObserver = new MutationObserver(scan)
    bodyObserver.observe(document.body, { childList: true })
    return () => {
      bodyObserver.disconnect()
      for (const observer of watched.values()) observer.disconnect()
    }
  }, [])

  return <>{children}</>
}
