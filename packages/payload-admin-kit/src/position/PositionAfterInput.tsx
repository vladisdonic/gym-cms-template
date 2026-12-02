'use client'

import { useField, useFormFields } from '@payloadcms/ui'
import { type RefObject, useEffect, useRef, useState } from 'react'

import { siblingPath } from './model'
import { PositionPicker } from './PositionPicker'
import { useMediaSource } from './source'
import type { PositionKitProps } from './types'

/**
 * Pole len na čítanie (zamknutý dokument, oprávnenia): `afterInput` dostane len `path`
 * a `useField` v Payload 3 `readOnly` nevracia → stav sa číta z inputu poľa vedľa.
 */
const useReadOnly = (host: RefObject<HTMLDivElement | null>, ready: boolean): boolean => {
  const [readOnly, setReadOnly] = useState(false)
  useEffect(() => {
    const input = host.current?.closest('.field-type')?.querySelector('input')
    if (!input) return
    const sync = () => setReadOnly(input.readOnly || input.disabled)
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(input, { attributes: true, attributeFilter: ['readonly', 'disabled'] })
    return () => observer.disconnect()
    // Obal existuje až s fotkou (`ready`); stav potom sleduje observer.
  }, [host, ready])
  return readOnly
}

/**
 * Výrez fotky pod poľom `position` (`admin.components.afterInput`, ako počítadlo znakov —
 * pole Payloadu ostáva nezmenené). Fotku berie zo súrodeneckého uploadu (`image`); bez fotky
 * sa nevykreslí. Hodnotu zapisuje do formulára → ukladá sa s dokumentom (koncept, verzie).
 */
export function PositionAfterInput({ path, kit }: { path: string; kit: PositionKitProps }) {
  const { value, setValue } = useField<string | null>({ path })
  const host = useRef<HTMLDivElement>(null)
  const image = useFormFields(([fields]) => fields[siblingPath(path, kit.image)]?.value)
  const src = useMediaSource(image, kit.relationTo)
  const readOnly = useReadOnly(host, Boolean(src))
  if (!src) return null

  return (
    <div ref={host} className="kit-position-host">
      <PositionPicker
        src={src}
        value={value}
        onChange={(next) => setValue(next)}
        readOnly={readOnly}
        labels={kit.labels}
      />
    </div>
  )
}
