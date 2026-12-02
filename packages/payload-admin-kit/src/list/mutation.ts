'use client'

/**
 * Zápisy zo zoznamu na jednom mieste: úpravy polí (bunky, peek, hromadná kategória) cez
 * endpoint kitu `POST /api/kit/patch` (`list/patch.ts`, pri draftoch rozhoduje server),
 * duplikát, zmazanie a ručné poradie cez `useDocApi`.
 */
import { useConfig } from '@payloadcms/ui'
import { useCallback } from 'react'

import { errorMessage } from '../media/upload'
import type { PatchResult } from './patch'

export type { PatchResult }

export const isPatchError = (
  result: PatchResult | undefined,
): result is Extract<PatchResult, { error: string }> => !result || 'error' in result

/** `patch(kolekcia, ids, dáta)` → výsledok pre každé id; chyba siete = chyba každého id. */
export const usePatch = () => {
  const {
    config: { serverURL, routes },
  } = useConfig()
  const url = `${serverURL ?? ''}${routes.api}/kit/patch`

  return useCallback(
    async (
      collection: string,
      ids: Array<number | string>,
      data: Record<string, unknown>,
    ): Promise<PatchResult[]> => {
      const failAll = (error: string, status: number) =>
        ids.map((id): PatchResult => ({ id, error, status }))
      try {
        const res = await fetch(url, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ collection, ids, data }),
        })
        const body = (await res.json().catch(() => null)) as {
          results?: PatchResult[]
          error?: string
        } | null
        if (!res.ok || !Array.isArray(body?.results)) {
          return failAll(typeof body?.error === 'string' ? body.error : '', res.status)
        }
        return body.results
      } catch {
        return failAll('', 0)
      }
    },
    [url],
  )
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string }

/**
 * Požiadavka na REST Payloadu alebo endpoint kitu. Chyba: hláška z odpovede (chyby polí
 * Payloadu cez `errorMessage`, endpointy kitu `{ error }`), inak prázdny text — volajúci
 * doplní vlastný záložný.
 */
const request = async <T>(url: string, init: RequestInit): Promise<ApiResult<T>> => {
  try {
    const res = await fetch(url, { credentials: 'include', ...init })
    const body = (await res.json().catch(() => null)) as (T & { error?: unknown }) | null
    if (!res.ok) {
      const own = typeof body?.error === 'string' ? body.error : ''
      return { ok: false, error: errorMessage(body, own) }
    }
    return { ok: true, data: body as T }
  } catch {
    return { ok: false, error: '' }
  }
}

const JSON_HEADERS = { 'Content-Type': 'application/json' }

/**
 * Ďalšie zápisy zoznamu jednej kolekcie: duplikát a zmazanie cez REST Payloadu (oprávnenia
 * prihláseného), ručné poradie cez `POST /api/kit/reorder`.
 */
export const useDocApi = (collection: string) => {
  const {
    config: { serverURL, routes },
  } = useConfig()
  const api = `${serverURL ?? ''}${routes.api}`
  const doc = (id: number | string) => `${api}/${collection}/${encodeURIComponent(String(id))}`
  return {
    duplicate: async (id: number | string): Promise<ApiResult<number | string>> => {
      const result = await request<{ doc?: { id?: unknown } }>(`${doc(id)}/duplicate`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: '{}',
      })
      if (!result.ok) return result
      const copy = result.data?.doc?.id
      return typeof copy === 'string' || typeof copy === 'number'
        ? { ok: true, data: copy }
        : { ok: false, error: '' }
    },
    remove: (id: number | string) => request<unknown>(doc(id), { method: 'DELETE' }),
    reorder: (ids: Array<number | string>) =>
      request<{ updated: number }>(`${api}/kit/reorder`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({ collection, ids }),
      }),
  }
}
