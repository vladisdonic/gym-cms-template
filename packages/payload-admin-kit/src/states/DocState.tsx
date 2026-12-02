'use client'

import { useAuth, useDocumentInfo, useFormProcessing } from '@payloadcms/ui'
import { useCallback, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

import { KitIcon } from '../shared/icons'
import { initials } from '../shared/text'
import { editorName, isOtherEditor } from './model'
import { UnpublishUndo } from './UnpublishUndo'
import type { DocStateKitProps } from './types'

const subscribeOnline = (notify: () => void) => {
  window.addEventListener('online', notify)
  window.addEventListener('offline', notify)
  return () => {
    window.removeEventListener('online', notify)
    window.removeEventListener('offline', notify)
  }
}

/** Pripojenie prehliadača; na serveri a pri hydratácii vždy „online“. */
const useOnline = () =>
  useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  )

/**
 * „Prevziať“ Payloadu: v režime len na čítanie tlačidlo `#take-over` v lište dokumentu, kým
 * je otvorený dialóg zámku, jeho tlačidlo. Logika prevzatia (`handleTakeOver`) nie je
 * exportovaná, preto ju kit nespúšťa sám.
 */
const takeOver = () => {
  const button =
    document.getElementById('take-over') ?? document.getElementById('document-locked-take-over')
  button?.click()
}

/**
 * Stavy dokumentu v lište:
 * - „Offline“ štítok, keď prehliadač stratí pripojenie,
 * - pruh „X práve upravuje tento dokument“ pod lištou, keď je dokument zamknutý iným
 *   používateľom (portál do `.doc-controls`, aby bol v toku a lepil sa s lištou).
 */
export function DocState({ kit }: { kit: DocStateKitProps }) {
  const { currentEditor, docConfig, documentIsLocked, uploadStatus } = useDocumentInfo()
  const processing = useFormProcessing()
  const { user } = useAuth()
  const online = useOnline()
  const [bar, setBar] = useState<HTMLElement | null>(null)
  // Stabilný ref: lišta sa hľadá len pri pripojení, nie pri každom renderi
  const findBar = useCallback(
    (node: HTMLSpanElement | null) => setBar(node?.closest<HTMLElement>('.doc-controls') ?? null),
    [],
  )
  // Nahrávanie súboru (kolekcie s upload): Payload priebeh nehlási → neurčitý pás v lište.
  const uploading =
    Boolean(docConfig && 'upload' in docConfig && docConfig.upload) &&
    (processing || uploadStatus === 'uploading')
  const locked = Boolean(documentIsLocked) && isOtherEditor(currentEditor, user?.id)
  const name = editorName(currentEditor, kit.labels.anotherUser)
  const [before, after = ''] = kit.labels.locked.split('{user}')

  return (
    <>
      <span hidden ref={findBar} />
      <UnpublishUndo labels={kit.labels} />
      {!online && (
        <span className="kit-offline" role="status">
          <KitIcon name="offline" />
          {kit.labels.offline}
        </span>
      )}
      {uploading &&
        bar &&
        createPortal(
          <div
            className="kit-progress kit-progress--busy"
            role="progressbar"
            aria-label={kit.labels.uploading}
          >
            <span className="kit-progress__bar" />
          </div>,
          bar,
        )}
      {locked &&
        bar &&
        createPortal(
          <div className="kit-locked" role="status">
            <span className="kit-locked__avatar" aria-hidden="true">
              {initials(name)}
            </span>
            <span className="kit-locked__text">
              {before}
              <strong>{name}</strong>
              {after}
            </span>
            <button type="button" className="kit-locked__take-over" onClick={takeOver}>
              {kit.labels.takeOver}
            </button>
          </div>,
          bar,
        )}
    </>
  )
}
