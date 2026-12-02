'use client'

/**
 * Klientsky stav skratiek zdieľaný medzi paletou a providerom skratiek: systém (⌘ / Ctrl)
 * a či má používateľ zapnuté rýchle skratky jedným písmenom.
 */
import { useCallback, useSyncExternalStore } from 'react'

import { formatKeys, isMacPlatform } from './keys'

/** Udalosť, ktorá otvorí prehľad skratiek (príkaz v palete). */
export const SHORTCUTS_OPEN_EVENT = 'kit:shortcuts-open'

/** Kľúč v Payload preferences (`payload-preferences`, per používateľ, bez zmeny schémy). */
export const SHORTCUTS_PREFERENCE = 'kit-shortcuts'

export type ShortcutsPreference = { quick?: boolean }

// ---------------------------------------------------------------------------
// Systém
// ---------------------------------------------------------------------------

const noSubscribe = () => () => {}

/** Systém sa počas behu nemení → zistí sa raz (getSnapshot sa volá pri každom rendri). */
let mac: boolean | undefined
const isMac = (): boolean => {
  if (mac === undefined) {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
    mac = isMacPlatform(nav.userAgentData?.platform || nav.platform || nav.userAgent || '')
  }
  return mac
}

/**
 * Mac / iPad → ⌘, inde Ctrl. Na serveri a pri hydratácii platí Mac (ako návrh), hneď potom
 * sa prepočíta v prehliadači.
 */
export const useIsMac = (): boolean => useSyncExternalStore(noSubscribe, isMac, () => true)

/** Formátovanie skratky pre aktuálny systém (texty, `title`). */
export const useFormatKeys = (): ((combo: string) => string) => {
  const onMac = useIsMac()
  return useCallback((combo: string) => formatKeys(combo, onMac), [onMac])
}

// ---------------------------------------------------------------------------
// Rýchle skratky (zapína si každý sám)
// ---------------------------------------------------------------------------

let quick = false
const listeners = new Set<() => void>()

export const setQuickShortcuts = (value: boolean): void => {
  if (quick === value) return
  quick = value
  listeners.forEach((listener) => listener())
}

const subscribeQuick = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useQuickShortcuts = (): boolean =>
  useSyncExternalStore(
    subscribeQuick,
    () => quick,
    () => false,
  )
