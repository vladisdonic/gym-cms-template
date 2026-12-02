'use client'

import { toast, useDocumentInfo, useForm, useFormModified, useFormProcessing } from '@payloadcms/ui'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useInDrawer, useMounted } from '../shared/hooks'
import { Kbd } from '../shortcuts/Kbd'
import { hasAutosave } from './model'
import type { UnsavedKitProps } from './types'

/** Najdlhšie čakanie na `reset` (server vráti stav formulára spravidla do sekundy). */
const RESET_TIMEOUT = 15_000

const withTimeout = <T,>(promise: Promise<T>, ms: number) =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(resolve, reject).finally(() => clearTimeout(timer))
  })

/**
 * Plávajúca lišta „Neuložené zmeny · Zahodiť · Uložiť ⌘S“
 * pre dokumenty bez automatického ukladania. Komponent je v slote `beforeDocumentControls`
 * (vnútri formulára → `useForm`), samotná lišta je portál do `body`, aby ju neorezala
 * prilepená hlavička. „Uložiť“ klikne na tlačidlo Payloadu v tomto formulári (validácia,
 * notifikácia, ⌘S ostávajú Payloadu); „Zahodiť“ vráti formulár na uložené dáta (`reset`).
 */
export function UnsavedBar({ kit }: { kit: UnsavedKitProps }) {
  const inDrawer = useInDrawer()
  const modified = useFormModified()
  const processing = useFormProcessing()
  const { reset, setModified } = useForm()
  const { data, savedDocumentData, docConfig } = useDocumentInfo()
  const anchor = useRef<HTMLSpanElement>(null)
  const [busy, setBusy] = useState(false)
  const [reloading, setReloading] = useState(false)
  const mounted = useMounted()

  // Znovu načítať až keď Payload vidí formulár ako neupravený — inak by jeho ochrana
  // neuložených zmien (beforeunload) ukázala dialóg prehliadača „Opustiť stránku?“.
  useEffect(() => {
    if (reloading && !modified) window.location.reload()
  }, [reloading, modified])

  const show = mounted && !inDrawer && modified && !hasAutosave(docConfig)

  // Miesto pod formulárom pre lištu (unsaved.css) — atribút namiesto :has() na celej stránke
  useEffect(() => {
    if (!show) return
    document.documentElement.setAttribute('data-kit-unsaved', '')
    return () => document.documentElement.removeAttribute('data-kit-unsaved')
  }, [show])
  const { labels } = kit

  const save = () => {
    const form = anchor.current?.closest('form')
    // Ako ⌘S Payloadu: pri konceptoch bez autosave „Uložiť koncept“ (#action-save-draft), inak
    // SaveButton (#action-save). #action-save je pri konceptoch Publikovať — ten lišta nespúšťa.
    const button =
      form?.querySelector<HTMLButtonElement>('#action-save-draft') ??
      form?.querySelector<HTMLButtonElement>('#action-save')
    button?.click()
  }

  const discard = async () => {
    // Bez pripojenia: `reset` pýta stav formulára od servera a pri výpadku siete sa nikdy
    // neukončí (chyba spadne mimo neho) → zmeny ostanú, len hláška.
    if (!navigator.onLine) {
      toast.error(labels.discardError)
      return
    }
    setBusy(true)
    // Lexical si po `reset` nechá napísaný text (stav formulára sa vráti, editor nie) →
    // pri formulári s textovým editorom zahodiť = znovu načítať uložený dokument.
    if (anchor.current?.closest('form')?.querySelector('[data-lexical-editor="true"]')) {
      setReloading(true)
      setModified(false)
      return
    }
    try {
      // Nový záznam nemá uložené dáta → prázdny formulár (predvolené hodnoty).
      await withTimeout(reset(data ?? savedDocumentData ?? {}), RESET_TIMEOUT)
    } catch {
      toast.error(labels.discardError)
    } finally {
      setBusy(false)
    }
  }

  const disabled = busy || processing
  return (
    <span ref={anchor} className="kit-unsaved__anchor" hidden>
      {show &&
        createPortal(
          <div className="kit-unsaved" role="region" aria-label={labels.unsaved}>
            <span className="kit-unsaved__dot" aria-hidden="true" />
            <span className="kit-unsaved__text">{labels.unsaved}</span>
            <button
              type="button"
              className="kit-unsaved__discard"
              onClick={discard}
              disabled={disabled}
            >
              {labels.discard}
            </button>
            <button type="button" className="kit-unsaved__save" onClick={save} disabled={disabled}>
              {labels.save}
              <Kbd keys="mod+s" className="kit-unsaved__kbd" aria-hidden="true" />
            </button>
          </div>,
          document.body,
        )}
    </span>
  )
}
