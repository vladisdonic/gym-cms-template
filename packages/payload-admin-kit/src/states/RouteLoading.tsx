'use client'

import { useRouteTransition } from '@payloadcms/ui'
import { type ReactNode, useEffect } from 'react'

/** Kostry sa ukážu až po tomto čase; rýchle prechody ostanú bez blikania. */
export const LOADING_DELAY_MS = 150

/**
 * Provider: kým Payload prechádza na inú stránku (`useRouteTransition().isTransitioning`),
 * nastaví na `<html>` atribút `data-kit-loading`. CSS z `styles/states.css` podľa neho
 * prekryje riadky tabuľky a dlaždice galérie kostrou v tvare obsahu (M2).
 */
export function RouteLoading({ children }: { children?: ReactNode }) {
  const { isTransitioning } = useRouteTransition()

  useEffect(() => {
    if (!isTransitioning) return
    const root = document.documentElement
    const timer = window.setTimeout(
      () => root.setAttribute('data-kit-loading', ''),
      LOADING_DELAY_MS,
    )
    return () => {
      window.clearTimeout(timer)
      root.removeAttribute('data-kit-loading')
    }
  }, [isTransitioning])

  return <>{children}</>
}
