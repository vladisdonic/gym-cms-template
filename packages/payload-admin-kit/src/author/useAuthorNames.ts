'use client'

import { useConfig } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import type { AuthorId } from './model'

/** Mená autorov zdieľané medzi panelom a verziami (meno používateľa sa mení zriedka). */
const cache = new Map<string, string | null>()

/**
 * Id autorov → mená z `GET /api/kit-authors`. Neznáme id sa načítajú naraz; kým nie sú,
 * meno chýba (riadok sa nezobrazí). Id bez mena ostane `null` a znova sa nepýta.
 */
export function useAuthorNames(ids: (AuthorId | null | undefined)[]): Record<string, string> {
  const {
    config: { routes, serverURL },
  } = useConfig()
  const keys = [...new Set(ids.filter((id) => id !== null && id !== undefined).map(String))]
  const key = keys.join(',')
  // Prekreslenie po načítaní; mená sa čítajú z cache.
  const [, rerender] = useState(0)

  useEffect(() => {
    const missing = key ? key.split(',').filter((id) => !cache.has(id)) : []
    if (!missing.length) return
    const controller = new AbortController()
    fetch(`${serverURL ?? ''}${routes.api}/kit-authors?ids=${missing.join(',')}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { names?: Record<string, string> }) => {
        for (const id of missing) cache.set(id, data.names?.[id] ?? null)
        rerender((v) => v + 1)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [key, routes.api, serverURL])

  const names: Record<string, string> = {}
  for (const id of keys) {
    const name = cache.get(id)
    if (name) names[id] = name
  }
  return names
}
