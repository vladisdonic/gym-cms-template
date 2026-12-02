'use client'

import type { ReactNode } from 'react'

/** Udalosť, ktorou tlačidlo hľadania otvorí paletu príkazov (`command` ju počúva na `window`). */
export const COMMAND_OPEN_EVENT = 'kit:command-open'

/**
 * Tlačidlo, ktoré otvorí paletu príkazov ⌘K (bočný panel, veľké pole na Prehľade).
 * Vzhľad určí `className`, obsah (ikona, text, `<kbd>`) dodá volajúci.
 */
export function SearchButton({ className, children }: { className: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      aria-keyshortcuts="Meta+K Control+K"
      onClick={() => window.dispatchEvent(new CustomEvent(COMMAND_OPEN_EVENT))}
    >
      {children}
    </button>
  )
}
