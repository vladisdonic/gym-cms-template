'use client'

import { toast, useConfig, useDocumentInfo, useForm, useLocale } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import { useEffect, useRef } from 'react'

import { canUndoUnpublish, wasUnpublished } from './model'
import { kitToast } from './toast'
import type { AdminKitStatesLabels } from './types'

const TOAST_ID = 'kit-unpublish-undo'

/**
 * Po zrušení publikovania (Payload: `hasPublishedDoc` true → false) ukáže toast „Späť“, ktorý
 * dokument publikuje znova rovnakou cestou ako tlačidlo Publikovať. Vlastný toast Payloadu
 * („Úspešne nezverejnené“) sa nahradí naším, aby neboli dva.
 */
export function UnpublishUndo({ labels }: { labels: AdminKitStatesLabels }) {
  const {
    collectionSlug,
    globalSlug,
    id,
    hasPublishedDoc,
    unpublishedVersionCount,
    setHasPublishedDoc,
    setUnpublishedVersionCount,
  } = useDocumentInfo()
  const { submit } = useForm()
  const { config } = useConfig()
  const locale = useLocale()?.code
  const key = `${collectionSlug ?? ''}/${globalSlug ?? ''}/${id ?? ''}`
  const prev = useRef<{ key: string; published: boolean }>(undefined)
  const draftsWhilePublished = useRef<number | undefined>(undefined)

  // Aktuálne hodnoty pre toast, ktorý žije dlhšie ako render.
  const latest = useRef({ submit, setHasPublishedDoc, setUnpublishedVersionCount })
  useEffect(() => {
    latest.current = { submit, setHasPublishedDoc, setUnpublishedVersionCount }
  })

  useEffect(() => {
    const next = { key, published: Boolean(hasPublishedDoc) }
    const unpublished = wasUnpublished(prev.current, next)
    prev.current = next
    // Počet konceptov z posledného stavu, keď bol dokument publikovaný (po zrušení ho Payload mení).
    if (next.published) draftsWhilePublished.current = unpublishedVersionCount
    if (!unpublished) return
    const undoable = canUndoUnpublish(draftsWhilePublished.current)

    const path: `/${string}` = globalSlug
      ? `/globals/${globalSlug}`
      : `/${collectionSlug}${id ? `/${id}` : ''}`
    const action = formatAdminURL({
      apiRoute: config.routes.api,
      path: `${path}?depth=0${locale ? `&locale=${locale}` : ''}`,
    })
    // Toast Payloadu môže prísť o chvíľu neskôr ako zmena stavu → zrušíme ho po dobu krátkeho okna.
    const dismissPayloadToast = () => {
      for (const t of toast.getToasts()) {
        if ('type' in t && t.type === 'success' && t.id !== TOAST_ID) toast.dismiss(t.id)
      }
    }
    dismissPayloadToast()
    // Payloadov toast príde až po odpovedi servera, o niečo neskôr ako zmena stavu.
    const timer = window.setInterval(dismissPayloadToast, 100)
    const stop = window.setTimeout(() => window.clearInterval(timer), 2000)
    kitToast.success(labels.unpublished, {
      id: TOAST_ID,
      // Bez „Späť“, ak mal dokument neuložený koncept (inak by Späť zverejnil koncept).
      action: !undoable
        ? undefined
        : {
            label: labels.undo,
            onAction: async () => {
              const result = await latest.current.submit({
                action,
                overrides: { _status: 'published' },
              })
              if (result) {
                latest.current.setUnpublishedVersionCount(0)
                latest.current.setHasPublishedDoc(true)
                kitToast.dismiss(TOAST_ID)
              }
            },
          },
    })
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(stop)
    }
  }, [
    key,
    hasPublishedDoc,
    unpublishedVersionCount,
    collectionSlug,
    globalSlug,
    id,
    config.routes.api,
    locale,
    labels,
  ])

  // Odchod z dokumentu: „Späť“ by volalo formulár, ktorý už neexistuje.
  useEffect(
    () => () => {
      kitToast.dismiss(TOAST_ID)
    },
    [],
  )

  return null
}
