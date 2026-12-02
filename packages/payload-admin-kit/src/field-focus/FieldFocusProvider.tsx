'use client'

import { toast, useConfig, useTranslation } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

import { getPreviewMode, setPreviewMode } from '../live-preview/mode'
import { readFlag, safeStorage, saveFlag } from '../shared/browser'
import { pathOfFocused, previewIframe, revealField } from './dom'
import {
  docFromAdminPath,
  findField,
  fieldLabelMap,
  type KitBlocksMap,
  type KitField,
} from './model'
import {
  type FieldFocusMessage,
  isTrustedMessage,
  MESSAGE,
  originOf,
  parseFieldMessage,
} from './protocol'
import type { FieldFocusKitProps } from './types'

const HINT_KEY = 'kit-field-focus:hint-seen'

// Nápoveda zmizne po prvom kliknutí na text v náhľade (stav v localStorage, ak je dostupný).
const hintListeners = new Set<() => void>()
const readHintSeen = () => readFlag(safeStorage(), HINT_KEY, false)
const markHintSeen = () => {
  saveFlag(safeStorage(), HINT_KEY, true)
  // Bez úložiska nápoveda zmizne aspoň do obnovenia stránky.
  hintSeenFallback = true
  hintListeners.forEach((listener) => listener())
}
let hintSeenFallback = false
const subscribeHint = (listener: () => void) => {
  hintListeners.add(listener)
  return () => hintListeners.delete(listener)
}

/** Pošle správu do iframu náhľadu, vždy na origin jeho adresy (nikdy `'*'`). */
const postToPreview = (iframe: HTMLIFrameElement | null, message: FieldFocusMessage) => {
  const origin = originOf(iframe?.getAttribute('src'), window.location.href)
  if (!iframe?.contentWindow || !origin) return
  iframe.contentWindow.postMessage(message, origin)
}

/** Mierka iframu náhľadu: rám A4 ho transformom zmenší do plochy (web v šírke zariadenia). */
const previewScale = (iframe: HTMLIFrameElement) =>
  iframe.offsetWidth ? iframe.getBoundingClientRect().width / iframe.offsetWidth : 1

const sendView = (iframe: HTMLIFrameElement | null) => {
  if (iframe) postToPreview(iframe, { type: MESSAGE.view, scale: previewScale(iframe) })
}

/**
 * Klik v živom náhľade otvorí pole (A5). Provider adminu: prijme `kit:focus-field` z iframu
 * náhľadu (overí `origin` aj `source`), otvorí záložku, rozbalí skupinu, zroluje a zafokusuje
 * pole; fokus poľa naopak zvýrazní text v náhľade. Upravovaný dokument určuje adresa editora.
 */
export function FieldFocusProvider({
  children,
  kit,
}: {
  children?: ReactNode
  kit: FieldFocusKitProps
}) {
  const { config, getEntityConfig } = useConfig()
  const { i18n } = useTranslation()
  const pathname = usePathname()

  const doc = useMemo(
    () => docFromAdminPath(pathname ?? '', config.routes?.admin),
    [pathname, config.routes?.admin],
  )
  const fields = useMemo<KitField[]>(() => {
    if (!doc) return []
    const entity = doc.collectionSlug
      ? getEntityConfig({ collectionSlug: doc.collectionSlug })
      : getEntityConfig({ globalSlug: doc.globalSlug })
    return (entity?.fields ?? []) as unknown as KitField[]
  }, [doc, getEntityConfig])
  // Bloky z `blockReferences` (napr. `pages.layout`) sú v `config.blocksMap`, nie v poli.
  const blocks = config.blocksMap as unknown as KitBlocksMap
  const labels = useMemo(() => fieldLabelMap(fields, i18n, blocks), [fields, i18n, blocks])

  // Aktuálne hodnoty pre listenery (registrujú sa raz).
  const state = useRef({ doc, fields, labels, i18n, kit, blocks })
  useEffect(() => {
    state.current = { doc, fields, labels, i18n, kit, blocks }
  }, [doc, fields, labels, i18n, kit, blocks])

  const [targets, setTargets] = useState<{ doc: string; count: number } | null>(null)
  const [stage, setStage] = useState<HTMLElement | null>(null)
  const hintSeen = useSyncExternalStore(
    subscribeHint,
    () => hintSeenFallback || readHintSeen(),
    () => true,
  )

  // Nový dokument v tom istom okne náhľadu: pošli mu ho (inak príde `ready` po načítaní).
  useEffect(() => {
    const iframe = previewIframe()
    if (doc && iframe) postToPreview(iframe, { type: MESSAGE.init, doc: doc.key, labels })
  }, [doc, labels])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const iframe = previewIframe()
      if (!iframe) return
      const expected = {
        origin: originOf(iframe.getAttribute('src'), window.location.href),
        source: iframe.contentWindow,
      }
      if (!isTrustedMessage(event, expected)) return
      const message = parseFieldMessage(event.data)
      const current = state.current
      if (!message || !current.doc) return

      if (message.type === MESSAGE.ready) {
        setTargets(null)
        postToPreview(iframe, { type: MESSAGE.init, doc: current.doc.key, labels: current.labels })
        sendView(iframe)
        return
      }
      if (message.type === MESSAGE.view || message.doc !== current.doc.key) return
      if (message.type === MESSAGE.targets) {
        setTargets({ doc: message.doc, count: message.count })
        setStage(iframe.closest<HTMLElement>('.kit-lp__stage') ?? iframe.parentElement)
        sendView(iframe)
        return
      }
      if (message.type === MESSAGE.focus) {
        // „Iba náhľad“ skrýva editor → klik na text ho vráti vedľa náhľadu; pole sa
        // hľadá až po vykreslení editora.
        const wasHidden = getPreviewMode() === 'only'
        setPreviewMode('split')
        const found = findField(current.fields, message.path, current.i18n, current.blocks)
        const reveal = () =>
          void revealField(message.path, found?.tabs ?? []).then((ok) => {
            if (ok) markHintSeen()
            else toast.info(current.kit.labels.notFound)
          })
        if (wasHidden) requestAnimationFrame(() => requestAnimationFrame(reveal))
        else reveal()
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // Fokus poľa vo formulári → rámik okolo jeho textu v náhľade.
  useEffect(() => {
    let last: { doc: string; path: string | null } | null = null
    const send = (path: string | null) => {
      const current = state.current.doc
      if (!current || (last?.doc === current.key && last.path === path)) return
      last = { doc: current.key, path }
      postToPreview(previewIframe(), { type: MESSAGE.highlight, doc: current.key, path })
    }
    const onFocusIn = (event: FocusEvent) => send(pathOfFocused(event.target))
    const onFocusOut = (event: FocusEvent) => {
      if (!event.relatedTarget) send(null)
    }
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  // Zmena plochy alebo zariadenia mení mierku náhľadu → rámik v náhľade ju vyrovná.
  useEffect(() => {
    if (!stage) return
    let timer: ReturnType<typeof setTimeout> | undefined
    // Rám A4 prepočíta mierku až po svojom renderi, preto s malým oneskorením.
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(() => sendView(previewIframe()), 80)
    })
    observer.observe(stage)
    const iframe = previewIframe()
    if (iframe) observer.observe(iframe)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [stage])

  const showHint =
    !hintSeen && !!doc && targets?.doc === doc.key && targets.count > 0 && !!stage?.isConnected

  // Plocha náhľadu môže siahať pod okraj okna: nápoveda ostane v jej viditeľnej časti.
  const hintRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const hint = hintRef.current
    if (!showHint || !stage || !hint) return
    let frame = 0
    const place = () => {
      frame = 0
      const below = stage.getBoundingClientRect().bottom - window.innerHeight
      hint.style.bottom = `${Math.max(12, below + 12)}px`
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place)
    }
    place()
    // Plocha dorastá po načítaní náhľadu bez udalosti scroll/resize.
    const observer = new ResizeObserver(schedule)
    observer.observe(stage)
    window.addEventListener('scroll', schedule, { capture: true, passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
    }
  }, [showHint, stage])

  return (
    <>
      {children}
      {showHint &&
        createPortal(
          <p ref={hintRef} className="kit-ff-hint" role="note">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 3 14 7-6 2-2 6z" />
            </svg>
            {kit.labels.hint}
          </p>,
          stage,
        )}
    </>
  )
}
