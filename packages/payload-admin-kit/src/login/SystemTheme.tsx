'use client'

import { useConfig } from '@payloadcms/ui'
import { type ReactNode, useEffect } from 'react'

/**
 * Systémový tmavý režim na stránkach bez prihlásenia (prihlásenie, obnova hesla). Payload 3.93
 * tam posiela klientsky config bez `admin.theme` (`createUnauthenticatedClientConfig`), preto
 * jeho ThemeProvider režim systému nezistí a ostane svetlý. Chromium dostane správny režim už
 * zo servera (client hint `Sec-CH-Prefers-Color-Scheme` z `withPayload`); Safari a Firefox ho
 * nemajú, tak ho kit doplní po hydratácii. Voľba používateľa (cookie) má prednosť.
 */
export function SystemTheme({ cookie, children }: { cookie: string; children?: ReactNode }) {
  const { config } = useConfig()
  // Klientsky config bez prihlásenia (`createUnauthenticatedClientConfig`) má tento príznak
  const unauthenticated = 'unauthenticated' in config && config.unauthenticated === true

  useEffect(() => {
    if (!unauthenticated) return
    if (document.cookie.split('; ').some((row) => row.startsWith(`${cookie}=`))) return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () =>
      document.documentElement.setAttribute('data-theme', media.matches ? 'dark' : 'light')
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [unauthenticated, cookie])

  return children
}
