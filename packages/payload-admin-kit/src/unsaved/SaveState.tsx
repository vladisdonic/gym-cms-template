'use client'

import { useDocumentInfo, useFormModified, useFormProcessing, useTranslation } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { formatDocDate } from '../edit/meta'
import { useInDrawer } from '../shared/hooks'
import { hasAutosave, relativeTime, tickInterval } from './model'
import type { UnsavedKitProps } from './types'

/**
 * Stav uloženia v hlavičke dokumentu:
 * „Uložené · pred 3 s“; pri zmenenom formulári „Neuložené zmeny“, pri autosave a počas
 * odosielania „Ukladá sa…“. Čas je z `savedDocumentData.updatedAt` (ako „Upravené“ pod
 * titulkom a v paneli). Relatívny čas až po pripojení v prehliadači (bez rozdielu SSR/klient).
 */
export function SaveState({ kit }: { kit: UnsavedKitProps }) {
  const inDrawer = useInDrawer()
  const modified = useFormModified()
  const processing = useFormProcessing()
  const { savedDocumentData, docConfig } = useDocumentInfo()
  const { i18n } = useTranslation()
  const [now, setNow] = useState<number | undefined>(undefined)
  const updatedAt = savedDocumentData?.updatedAt as string | undefined
  const then = updatedAt ? Date.parse(updatedAt) : NaN

  // Prepočet len keď sa text ukazuje (nie vo vnorenom dokumente) a kým je čas relatívny
  useEffect(() => {
    if (inDrawer || Number.isNaN(then)) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = () => {
      const current = Date.now()
      setNow(current)
      const next = tickInterval(current, then)
      if (next !== null) timer = setTimeout(tick, next)
    }
    tick()
    return () => clearTimeout(timer)
  }, [inDrawer, then])

  if (inDrawer) return null
  const autosave = hasAutosave(docConfig)
  const { labels } = kit
  let text = ''
  // Autosave: kým sa zmena neuloží (Payload ukladá po pauze v písaní), „Ukladá sa…“
  if (processing || (autosave && modified)) text = labels.saving
  else if (modified) text = labels.unsaved
  else if (now !== undefined && !Number.isNaN(then)) {
    const time =
      relativeTime(now, then, labels) ??
      formatDocDate(updatedAt, { locale: i18n.language || 'sk', time: true })
    if (time) text = labels.saved.replace('{time}', time)
  }
  return <span className="kit-save-state kit-num">{text}</span>
}
