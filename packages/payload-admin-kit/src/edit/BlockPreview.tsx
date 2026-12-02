'use client'

import { useConfig, useRowLabel } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { rowNumberText } from '../fields/model'
import { previewButtons, previewText, previewTitle, uploadRef, valueAt } from './model'
import type { BlockPreviewProps } from './types'

/**
 * Náhľady obrázkov naprieč blokmi (jeden dotaz na súbor za načítanie adminu). Neúspešný
 * dotaz (sieť, vypršané prihlásenie) sa z cache vyhodí, aby ho ďalšie zobrazenie bloku (otvorenie
 * dokumentu, zmena obrázka) skúsilo znova.
 */
const thumbs = new Map<string, Promise<string | undefined>>()

const loadThumb = (api: string, collection: string, id: number | string) => {
  const key = `${collection}:${id}`
  let pending = thumbs.get(key)
  if (!pending) {
    pending = fetch(`${api}/${collection}/${encodeURIComponent(String(id))}?depth=0`, {
      credentials: 'include',
    })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json()
      })
      .then((doc: unknown) => uploadRef(doc)?.src)
      .catch(() => {
        if (thumbs.get(key) === pending) thumbs.delete(key)
        return undefined
      })
    thumbs.set(key, pending)
  }
  return pending
}

/** URL náhľadu: priamo z dát, inak dočítaná z kolekcie uploadu. */
const useThumb = (value: unknown, collection: string | undefined): string | undefined => {
  const { config } = useConfig()
  const ref = uploadRef(value)
  const id = ref?.src ? undefined : ref?.id
  const [loaded, setLoaded] = useState<{ key: string; src?: string } | null>(null)
  const key = id !== undefined && collection ? `${collection}:${id}` : ''

  useEffect(() => {
    if (!key || id === undefined || !collection) return
    let alive = true
    const api = `${config.serverURL ?? ''}${config.routes.api}`
    void loadThumb(api, collection, id).then((src) => {
      if (alive) setLoaded({ key, src })
    })
    return () => {
      alive = false
    }
  }, [key, id, collection, config.serverURL, config.routes.api])

  if (ref?.src) return ref.src
  return loaded?.key === key ? loaded.src : undefined
}

/**
 * Riadok bloku ako náhľad: štítok bloku s poradím a pod ním nadpis, text,
 * tlačidlá a obrázok z dát riadku. `admin.components.Label` bloku (pridá `documentBlock`);
 * kliknutím na riadok Payload otvorí formulár bloku, náhľad sa vtedy zbalí na štítok (CSS).
 */
export function BlockPreview({
  label,
  labels,
  kicker,
  title,
  text,
  image,
  imageCollection,
  buttons,
}: BlockPreviewProps) {
  const { data, rowNumber } = useRowLabel<Record<string, unknown>>()
  const kickerText = previewText(valueAt(data, kicker), 80)
  const titleLines = previewTitle(valueAt(data, title))
  const body = previewText(valueAt(data, text))
  const buttonTexts = previewButtons(data, buttons)
  const imageValue = valueAt(data, image)
  const thumb = useThumb(imageValue, imageCollection)
  const hasImage = Boolean(uploadRef(imageValue))
  const empty = !kickerText && !titleLines.length && !body && !buttonTexts.length && !hasImage

  return (
    <span className="kit-block">
      <span className="kit-block__head">
        <span className="kit-block__no">{rowNumberText(rowNumber ?? 0)}</span>
        <span className="kit-block__name">{label}</span>
      </span>
      <span className="kit-block__preview">
        {empty ? (
          <span className="kit-block__empty">{labels.emptyBlock}</span>
        ) : (
          <>
            <span className="kit-block__body">
              {kickerText && <span className="kit-block__kicker">{kickerText}</span>}
              {titleLines.length > 0 && (
                <span className="kit-block__title">
                  {titleLines.map((line, i) => (
                    <span key={i}>{line}</span>
                  ))}
                </span>
              )}
              {body && <span className="kit-block__text">{body}</span>}
              {buttonTexts.length > 0 && (
                <span className="kit-block__buttons">
                  {buttonTexts.map((b, i) => (
                    <span key={i} className="kit-block__button">
                      {b}
                    </span>
                  ))}
                </span>
              )}
            </span>
            {image && (
              <span className="kit-block__media">
                {thumb && (
                  // eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie
                  <img src={thumb} alt="" loading="lazy" />
                )}
              </span>
            )}
          </>
        )}
      </span>
    </span>
  )
}
