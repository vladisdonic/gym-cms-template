'use client'

import { useLivePreviewContext } from '@payloadcms/ui'
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

import { isPreviewShortcut } from '../command/model'
import { type PreviewMode, setPreviewMode, usePreviewMode } from '../live-preview/mode'
import type { AdminKitEditLabels } from './types'
import { readFlag, safeStorage, saveFlag } from '../shared/browser'
import { writingStorageKey } from './writing'
import { useFormatKeys } from '../shortcuts/client'
import { Kbd } from '../shortcuts/Kbd'
import { KitIcon } from '../shared/icons'
import { useInDrawer } from '../shared/hooks'

/** Zmena v inej karte (udalosť `storage`). */
const subscribeStorage = (onChange: () => void) => {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

/** Props z pluginu (`admin.components.edit.beforeDocumentControls` → `clientProps.kit`). */
export type WritingKitProps = {
  collection: string
  labels: AdminKitEditLabels
}

/**
 * Prepínač režimu písania v lište dokumentu, klávesová skratka ⌘\ / Ctrl+\.
 *
 * - Kolekcia so živým náhľadom: režim písania = náhľad skrytý; stav drží Payload
 *   (`isLivePreviewing`, ukladá ho do svojich preferencií), kit ho len prepína.
 * - Bez živého náhľadu: zapína a vypína široký stĺpec, stav je v `localStorage`.
 *
 * CSS (`styles/edit.css`) zapne rozloženie cez `:has(.kit-writing[data-writing='true'])`,
 * takže prvé vykreslenie zo servera už má správny stĺpec.
 */
export function WritingToggle({ kit }: { kit: WritingKitProps }) {
  const inDrawer = useInDrawer()
  const { isLivePreviewing, setIsLivePreviewing, url } = useLivePreviewContext()
  const hasPreview = Boolean(url)
  const key = writingStorageKey(kit.collection)
  // Server a prvé vykreslenie: zapnuté (bez bliknutia pri predvolenom stave), potom localStorage.
  const stored = useSyncExternalStore(
    subscribeStorage,
    () => readFlag(safeStorage(), key, true),
    () => true,
  )
  // Prepnutie v tejto karte platí aj vtedy, keď sa do úložiska zapísať nedá.
  const [own, setOwn] = useState<boolean | null>(null)

  const writing = hasPreview ? !isLivePreviewing : (own ?? stored)

  const toggle = useCallback(() => {
    const next = !writing
    saveFlag(safeStorage(), key, next)
    if (hasPreview) {
      setIsLivePreviewing(!next)
      // Náhľad sa vždy otvorí vedľa písania (režim „Iba náhľad“ platí len kým je otvorený).
      setPreviewMode('split')
    } else setOwn(next)
  }, [writing, hasPreview, key, setIsLivePreviewing])

  useEffect(() => {
    if (inDrawer) return
    const onKey = (e: KeyboardEvent) => {
      if (!isPreviewShortcut(e)) return
      e.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inDrawer, toggle])

  // V drawri (vnorený dokument) ostáva bežný formulár.
  if (inDrawer) return null

  // Otvorený náhľad: prepínač troch režimov namiesto tlačidla.
  if (hasPreview && !writing) return <PreviewModes labels={kit.labels} onWrite={toggle} />

  const label = hasPreview
    ? writing
      ? kit.labels.showPreview
      : kit.labels.hidePreview
    : kit.labels.writing

  return (
    <button
      type="button"
      className="kit-writing"
      data-writing={writing}
      aria-pressed={hasPreview ? undefined : writing}
      aria-keyshortcuts="Meta+\ Control+\"
      title={label}
      onClick={toggle}
    >
      <KitIcon name="split" />
      <span className="kit-writing__label">{label}</span>
      <Kbd keys="mod+\" className="kit-writing__kbd" aria-hidden="true" />
    </button>
  )
}

type Mode = 'write' | PreviewMode

const MODE_ICON: Record<Mode, React.ReactNode> = {
  write: <path d="M3 13h2.5L13 5.5 10.5 3 3 10.5zM9 4.5 11.5 7" />,
  split: (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M8 2.5v11" />
    </>
  ),
  only: (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M2 5.5h12" />
    </>
  ),
}

/**
 * Prepínač pri otvorenom náhľade: Písať / Písať + náhľad / Iba náhľad.
 * „Písať“ zavrie náhľad (režim písania), ostatné prepínajú rozloženie rámu náhľadu.
 * Skupina `role="radiogroup"`, šípky menia výber.
 */
function PreviewModes({ labels, onWrite }: { labels: AdminKitEditLabels; onWrite: () => void }) {
  const mode = usePreviewMode()
  const format = useFormatKeys()
  const options: { value: Mode; label: string }[] = [
    { value: 'write', label: labels.modeWrite },
    { value: 'split', label: labels.modeSplit },
    { value: 'only', label: labels.modeOnly },
  ]
  const pick = (value: Mode) => {
    if (value === 'write') onWrite()
    else setPreviewMode(value)
  }
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const index = options.findIndex((o) => o.value === mode)
    const next = options[(index + step + options.length) % options.length]
    // „Písať“ zavrie náhľad a skupina zmizne → fokus prejde na tlačidlo „Ukázať náhľad“.
    pick(next.value)
    if (next.value !== 'write')
      event.currentTarget.querySelector<HTMLElement>(`[data-mode="${next.value}"]`)?.focus()
  }

  return (
    <div
      className="kit-modes"
      role="radiogroup"
      aria-label={labels.modes}
      aria-keyshortcuts="Meta+\ Control+\"
      data-writing="false"
      onKeyDown={onKeyDown}
    >
      {options.map(({ value, label }) => {
        const checked = value === mode
        return (
          <button
            key={value}
            type="button"
            role="radio"
            className="kit-modes__option"
            data-mode={value}
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            title={value === 'write' ? `${label} · ${format('mod+\\')}` : label}
            onClick={() => pick(value)}
          >
            <svg className="kit-modes__icon" viewBox="0 0 16 16" aria-hidden="true">
              {MODE_ICON[value]}
            </svg>
            <span className="kit-modes__label">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
