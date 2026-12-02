'use client'

import { toast, useAuth, useModal, usePreferences } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react'

import { fill, newRecordTarget } from '../command/model'
import { COMMAND_OPEN_EVENT } from '../nav/SearchButton'
import { useAdminEntities, useAdminNavigate } from '../shared/hooks'
import {
  SHORTCUTS_OPEN_EVENT,
  SHORTCUTS_PREFERENCE,
  type ShortcutsPreference,
  setQuickShortcuts,
  useFormatKeys,
  useQuickShortcuts,
} from './client'
import { KeySteps } from './Kbd'
import {
  collectionFromPath,
  goTargets,
  IDLE,
  isEditable,
  resolveKey,
  SEQUENCE_HINT_MS,
  SEQUENCE_MS,
  type ShortcutAction,
} from './model'
import { ShortcutsOverlay } from './ShortcutsOverlay'
import type { AdminKitShortcutsLabels } from './types'

/** Props z pluginu (`admin.components.providers` → `clientProps.kit`). */
export type ShortcutsKitProps = {
  /** Skoky `G` + písmeno (písmená malé, overené pluginom). */
  goTo: Record<string, string>
  /** Text odkazu na Prehľad (rovnaký ako v bočnom paneli). */
  home: string
  /** Texty „Nový …“ podľa kolekcie (rovnaké ako v palete). */
  newLabels: Record<string, string>
  labels: AdminKitShortcutsLabels
}

/**
 * Klávesové skratky adminu: `?` otvorí prehľad, po zapnutí rýchlych skratiek `G` + písmeno
 * skočí do sekcie a `N` založí nový záznam. Skratky s ⌘/Ctrl majú svoje komponenty
 * (paleta, režim písania, publikovanie); tu je len ich prehľad.
 */
export function ShortcutsProvider({
  children,
  kit,
}: {
  children?: ReactNode
  kit: ShortcutsKitProps
}) {
  const { user } = useAuth()
  // Podľa id (nie objektu): obnovenie tokenu dá nový objekt, nastavenie sa nemá načítať znova.
  const userId = user?.id
  const { modalState } = useModal()
  const { entities, can, href, adminRoute } = useAdminEntities()
  const go = useAdminNavigate()
  const pathname = usePathname()
  const { getPreference, setPreference } = usePreferences()
  const quick = useQuickShortcuts()
  const format = useFormatKeys()
  const { labels } = kit

  const [helpOpen, setHelpOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const state = useRef(IDLE)
  const timers = useRef<{ hint?: number; reset?: number }>({})
  /**
   * Hláška po skoku sa ukáže po príchode na cieľ. Nastaví sa len pri navigácii, ktorú
   * nezastavila ochrana Payloadu (po potvrdení „Odísť bez uloženia“ hláška nie je).
   */
  const announce = useRef<{ href: string; text: string } | null>(null)

  const targets = useMemo(
    () => goTargets(kit.goTo, entities, kit.home, href),
    [kit.goTo, kit.home, entities, href],
  )

  // Uložené nastavenie používateľa (Payload preferences). Do načítania vypnuté, aby sa
  // nastavenie predchádzajúceho používateľa v tej istej karte neprenieslo.
  useEffect(() => {
    setQuickShortcuts(false)
    if (userId === undefined) return
    let alive = true
    getPreference<ShortcutsPreference | undefined>(SHORTCUTS_PREFERENCE)
      .then((value) => {
        if (alive) setQuickShortcuts(Boolean(value?.quick))
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [userId, getPreference])

  const changeQuick = (value: boolean) => {
    setQuickShortcuts(value)
    void setPreference<ShortcutsPreference>(SHORTCUTS_PREFERENCE, { quick: value }).catch(() => {})
  }

  const jump = (target: string, label: string, keys: string) => {
    // Už som tam (napr. N na stránke nového záznamu) → nič.
    if (target.split('?')[0] === pathname) return
    const text = fill(labels.jumped, { label, keys: format(keys) })
    announce.current = go(target) ? { href: target, text } : null
  }

  // Príchod na cieľ skoku → krátka hláška, aby bolo jasné, čo sa stalo.
  useEffect(() => {
    const next = announce.current
    if (!next) return
    if (next.href.split('?')[0] === pathname) toast.info(next.text)
    announce.current = null
  }, [pathname])

  const run = (action: ShortcutAction) => {
    if (action.type === 'help') {
      setHelpOpen(true)
      return
    }
    if (action.type === 'goto') {
      const { target } = action
      jump(target.href, target.label, `g ${target.key}`)
      return
    }
    // N: nový záznam v kolekcii, kde som; inde paleta (tam sú akcie „Nový …“).
    const target = newRecordTarget({
      slug: collectionFromPath(pathname, adminRoute),
      entities,
      can,
      href,
      newLabels: kit.newLabels,
    })
    if (target) jump(target.href, target.label ?? labels.newRecord, 'n')
    else window.dispatchEvent(new Event(COMMAND_OPEN_EVENT))
  }

  const clearSequence = useCallback(() => {
    window.clearTimeout(timers.current.hint)
    window.clearTimeout(timers.current.reset)
    timers.current = {}
    state.current = IDLE
    setPending(false)
  }, [])

  /** Otvorený dialóg, modal alebo drawer Payloadu → písmená nepatria adminu. */
  const blocked = (target: EventTarget | null) =>
    isEditable(target instanceof HTMLElement ? target : null) ||
    isEditable(document.activeElement as HTMLElement | null) ||
    Object.values(modalState).some((modal) => modal.isOpen) ||
    document.querySelector('dialog[open]') !== null

  // Najnovší stav bez opätovného viazania listenera pri každej navigácii.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // Bez rýchlych skratiek a mimo sekvencie platí len `?` — zvyšok netreba kontrolovať.
    if (!quick && e.key !== '?' && state.current.leader === null) return
    if (e.defaultPrevented || blocked(e.target)) {
      if (state.current.leader !== null) clearSequence()
      return
    }
    const result = resolveKey(e, { state: state.current, now: Date.now(), quick, targets })
    const started = state.current.leader === null && result.state.leader !== null
    if (result.state.leader === null) clearSequence()
    else state.current = result.state
    if (started) {
      timers.current.hint = window.setTimeout(() => setPending(true), SEQUENCE_HINT_MS)
      timers.current.reset = window.setTimeout(clearSequence, SEQUENCE_MS)
    }
    if (!result.handled) return
    e.preventDefault()
    if (result.action) run(result.action)
  })

  const signedIn = Boolean(user)
  useEffect(() => {
    if (!signedIn) return
    const handler = (e: KeyboardEvent) => onKey(e)
    const onOpen = () => setHelpOpen(true)
    window.addEventListener('keydown', handler)
    window.addEventListener(SHORTCUTS_OPEN_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', handler)
      window.removeEventListener(SHORTCUTS_OPEN_EVENT, onOpen)
    }
  }, [signedIn])

  // Zmena stránky alebo vypnutie rýchlych skratiek zruší rozbehnutú sekvenciu.
  useEffect(() => clearSequence, [pathname, quick, clearSequence])

  if (!user) return <>{children}</>

  return (
    <>
      {children}
      <ShortcutsOverlay
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        labels={labels}
        targets={targets}
        quick={quick}
        onQuickChange={changeQuick}
      />
      {pending && (
        <div className="kit-keys-pending" role="status">
          <span className="kit-keys-pending__lab">
            <KeySteps keys="g" className="kit-keys__kbd" /> {labels.pending}
          </span>
          {targets.map((t) => (
            <span key={t.key} className="kit-keys-pending__item">
              <KeySteps keys={t.key} className="kit-keys__kbd" /> {t.label}
            </span>
          ))}
        </div>
      )}
    </>
  )
}
