'use client'

import { useAuth, useConfig } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useRef } from 'react'

import { shouldWarm, warmupUrl } from './model'
import type { DbWarmupKitProps } from './types'

/**
 * Zahriatie databázy pri návrate prihláseného editora (provider adminu). Serverless DB
 * (Neon Free) po pár minútach bez dotazu uspí compute a prvý dotaz potom trvá ~1 s. Keď sa
 * editor po `idleMs` bez načítania stránky vráti (karta znova viditeľná, pohyb myši, klávesa),
 * pošle sa na pozadí jeden lacný dotaz — DB sa prebúdza, kým editor klikne.
 *
 * Najviac jeden dotaz za `idleMs` a len pri aktivite editora: DB nedrží hore, keď nikto
 * nepracuje. Prihlasovaciu stránku nerieši — tá sa pri vykreslení pýta DB sama.
 */
export function DbWarmup({ children, kit }: { children?: ReactNode; kit: DbWarmupKitProps }) {
  const { config } = useConfig()
  const { user } = useAuth()
  const pathname = usePathname()
  const lastServerAt = useRef(0)

  // Načítanie stránky aj klientska navigácia = požiadavka na server (DB je hore). Približne:
  // autosave či zmena filtra cestu nemenia — po 4 min vtedy príde jeden zbytočný (lacný) dotaz.
  useEffect(() => {
    lastServerAt.current = Date.now()
  }, [pathname])

  const loggedIn = Boolean(user)
  const url = warmupUrl(config.routes.api, config.admin.user)

  useEffect(() => {
    if (!loggedIn) return
    const onActivity = () => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      if (!shouldWarm({ loggedIn, now, lastServerAt: lastServerAt.current, idleMs: kit.idleMs })) {
        return
      }
      lastServerAt.current = now
      // Bez cookie: Payload neoveruje prihlásenie → jeden dotaz do DB (`init`), nie dva.
      void fetch(url, { cache: 'no-store', credentials: 'omit' }).catch(() => {})
    }
    const options = { capture: true, passive: true } as const
    document.addEventListener('visibilitychange', onActivity)
    window.addEventListener('pointermove', onActivity, options)
    window.addEventListener('keydown', onActivity, options)
    return () => {
      document.removeEventListener('visibilitychange', onActivity)
      window.removeEventListener('pointermove', onActivity, options)
      window.removeEventListener('keydown', onActivity, options)
    }
  }, [kit.idleMs, loggedIn, url])

  return <>{children}</>
}
