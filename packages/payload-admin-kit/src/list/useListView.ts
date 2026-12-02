'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useSyncExternalStore, useTransition } from 'react'

import { cookieView, needsRefresh, shownView, viewCookieValue } from './model'
import type { ListView } from './types'

/** Zmena zobrazenia v tomto okne (zoznamy R4 aj médiá). */
const VIEW_EVENT = 'kit:list-view'

// Cookie nemá udalosť zmeny: v tomto okne vlastná udalosť, voľbu z inej karty prevezme
// pri návrate do okna (`focus`).
const subscribe = (onChange: () => void) => {
  window.addEventListener(VIEW_EVENT, onChange)
  window.addEventListener('focus', onChange)
  return () => {
    window.removeEventListener(VIEW_EVENT, onChange)
    window.removeEventListener('focus', onChange)
  }
}

/**
 * Zobrazenie Galéria / Tabuľka z cookie (`viewCookie`). Server načíta dáta galérie len keď ju
 * vykreslil (`serverView`), a jeho tabuľka ukazuje stav pri vykreslení. Stránka sa načíta
 * znova podľa `needsRefresh`; dovtedy ostane pôvodné zobrazenie (`shownView`).
 */
export const useListView = ({
  slug,
  serverView,
  stale = false,
}: {
  slug: string
  /** Zobrazenie, s ktorým server stránku vykreslil. */
  serverView: ListView
  /** Galéria ukazuje zmeny, ktoré tabuľka zo servera nemá (napr. alt text v médiách). */
  stale?: boolean
}) => {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const view = useSyncExternalStore(
    subscribe,
    () => cookieView(document.cookie, slug) ?? serverView,
    () => serverView,
  )

  const setView = useCallback(
    (next: ListView) => {
      document.cookie = viewCookieValue(slug, next)
      window.dispatchEvent(new Event(VIEW_EVENT))
      if (needsRefresh(next, serverView, stale)) startTransition(() => router.refresh())
    },
    [router, serverView, slug, stale],
  )

  return { view, shown: shownView(view, serverView), pending, setView }
}
