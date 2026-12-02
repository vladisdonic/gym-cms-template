'use client'

import { useDocumentInfo, useField, useListDrawer } from '@payloadcms/ui'
import type { CollectionSlug } from 'payload'
import { useState } from 'react'

import { defaultPositionLabels } from '../position/labels'
import { parsePositionValue } from '../position/model'
import { PositionPicker } from '../position/PositionPicker'
import { useMediaSource } from '../position/source'
import type { AdminKitEditLabels } from './types'

export type DocCoverKitProps = {
  /** Cesty v skupine titulnej fotky (`cover.image`, `cover.position`). */
  image: string
  position: string
  /** Kolekcia uploadu. */
  relationTo: string
  labels: Pick<
    AdminKitEditLabels,
    'coverEmpty' | 'coverChange' | 'coverPick' | 'coverCrop' | 'coverCropDone'
  >
}

/**
 * Titulná fotka nad titulkom článku: fotka
 * s aktuálnym výrezom (`object-position`, ako na webe), tlačidlá „Zmeniť“ (výber z Médií,
 * kde sa dá aj nahrať) a „Upraviť výrez“ (bod záujmu). Samotné pole fotky (alt, popiska,
 * výrez) ostáva v paneli dokumentu; tu sa len zobrazuje a mení. `ui` pole z `edit.writing`.
 */
export function DocCover({
  kit,
  readOnly: formReadOnly,
}: {
  kit: DocCoverKitProps
  readOnly?: boolean
}) {
  const { docPermissions } = useDocumentInfo()
  // Zamknutý dokument (upravuje iný používateľ) alebo bez práva úpravy → len náhľad.
  const readOnly = Boolean(formReadOnly) || (docPermissions ? !docPermissions.update : false)
  const image = useField<unknown>({ path: kit.image })
  const position = useField<string | null>({ path: kit.position })
  const src = useMediaSource(image.value, kit.relationTo, 1200)
  const [cropping, setCropping] = useState(false)
  const [ListDrawer, , { openDrawer, closeDrawer }] = useListDrawer({
    collectionSlugs: [kit.relationTo as CollectionSlug],
    uploads: true,
  })
  const { labels } = kit
  const point = parsePositionValue(position.value)
  const hasImage = Boolean(image.value)
  const currentId =
    image.value && typeof image.value === 'object' && 'id' in image.value
      ? (image.value as { id: unknown }).id
      : image.value

  return (
    <div className="kit-doc-cover" data-empty={!hasImage || undefined}>
      <div className="kit-doc-cover__frame">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie
          <img
            className="kit-doc-cover__image"
            src={src}
            alt=""
            style={{ objectPosition: `${point.x}% ${point.y}%` }}
          />
        )}
        {!hasImage && <span className="kit-doc-cover__empty">{labels.coverEmpty}</span>}
        {!readOnly && (
          <div className="kit-doc-cover__actions">
            <button type="button" className="kit-doc-cover__button" onClick={openDrawer}>
              {hasImage ? labels.coverChange : labels.coverPick}
            </button>
            {src && (
              <button
                type="button"
                className="kit-doc-cover__button"
                aria-expanded={cropping}
                onClick={() => setCropping((v) => !v)}
              >
                {cropping ? labels.coverCropDone : labels.coverCrop}
              </button>
            )}
          </div>
        )}
      </div>
      {cropping && src && !readOnly && (
        <PositionPicker
          src={src}
          value={position.value}
          onChange={(next) => position.setValue(next)}
          labels={defaultPositionLabels}
        />
      )}
      <ListDrawer
        onSelect={({ doc }) => {
          // Nová fotka → výrez z predošlej neplatí; tá istá fotka si výrez nechá.
          if (String(doc.id) !== String(currentId)) {
            image.setValue(doc.id)
            position.setValue(null)
          }
          closeDrawer()
        }}
      />
    </div>
  )
}
