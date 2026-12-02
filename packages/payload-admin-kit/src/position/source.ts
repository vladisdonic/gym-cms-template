'use client'

import { useConfig } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { previewUrl } from '../media/model'

/** Náhľady fotiek (bez orezania) raz za načítanie adminu; kľúč = kolekcia, id a min. šírka. */
const sources = new Map<string, Promise<string | undefined>>()

const loadSource = (api: string, collection: string, id: string, min: number) => {
  const key = `${collection}:${id}:${min}`
  let pending = sources.get(key)
  if (!pending) {
    pending = fetch(`${api}/${collection}/${encodeURIComponent(id)}?depth=0`, {
      credentials: 'include',
    })
      .then((res) => (res.ok ? (res.json() as Promise<Record<string, unknown>>) : null))
      .then((doc) => (doc ? previewUrl(doc, min) : undefined))
      .catch(() => undefined)
      .then((src) => {
        // Neúspech (sieť, prihlásenie) sa nepamätá → ďalšie zobrazenie to skúsi znova.
        if (!src && sources.get(key) === pending) sources.delete(key)
        return src
      })
    sources.set(key, pending)
  }
  return pending
}

/** Id alebo dokument uploadu (hĺbka 0 / 1). */
const uploadValue = (value: unknown): { id?: string; doc?: Record<string, unknown> } => {
  if (typeof value === 'number' || (typeof value === 'string' && value)) {
    return { id: String(value) }
  }
  if (value && typeof value === 'object' && 'id' in value) {
    return { doc: value as Record<string, unknown> }
  }
  return {}
}

/**
 * URL fotky z hodnoty uploadu vo formulári (id alebo dokument): najmenšia veľkosť aspoň `min` px
 * (`previewUrl`, bez orezania — percentá výrezu sedia s originálom), inak originál.
 */
export const useMediaSource = (
  value: unknown,
  collection: string,
  min = 640,
): string | undefined => {
  const { config } = useConfig()
  const { id, doc } = uploadValue(value)
  const [loaded, setLoaded] = useState<{ key: string; src?: string } | null>(null)
  const key = id ? `${collection}:${id}:${min}` : ''

  useEffect(() => {
    if (!id) return
    let alive = true
    const api = `${config.serverURL ?? ''}${config.routes.api}`
    void loadSource(api, collection, id, min).then((src) => {
      if (alive) setLoaded({ key: `${collection}:${id}:${min}`, src })
    })
    return () => {
      alive = false
    }
  }, [id, collection, min, config.serverURL, config.routes.api])

  if (doc) return previewUrl(doc, min)
  return loaded && loaded.key === key ? loaded.src : undefined
}
