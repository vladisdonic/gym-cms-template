'use client'

import { useAuth, useConfig, useTheme } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'

import type { AdminKitQuickAction } from '../dashboard/types'
import type { KitIconName } from '../nav/icons'
import { KitIcon } from '../nav/icons'
import { COMMAND_OPEN_EVENT } from '../nav/NavClient'
import { useAdminEntities, useAdminNavigate, useModalDialog } from '../shared/hooks'
import { SHORTCUTS_OPEN_EVENT, useFormatKeys, useQuickShortcuts } from '../shortcuts/client'
import { KeySteps } from '../shortcuts/Kbd'
import { collectionFromPath } from '../shortcuts/model'
import {
  assembleGroups,
  buildStatic,
  type CommandGroup,
  docGroupsFor,
  docItems,
  fill,
  filterStatic,
  flattenGroups,
  highlightParts,
  indexForKey,
  isCommandShortcut,
  isNewWindowEnter,
  searchQuery,
  searchTargets,
  withContext,
} from './model'
import type { AdminKitCommandLabels } from './types'

/** Props z pluginu (`admin.components.providers` → `clientProps.kit`). */
export type CommandKitProps = {
  collections?: string[]
  actions: AdminKitQuickAction[]
  limit: number
  debounce: number
  icons: Record<string, KitIconName>
  labels: AdminKitCommandLabels
  /** Web pre príkaz „Otvoriť web“ (`dashboard.siteUrl` / `nav.siteUrl`, `brand.domain`). */
  site?: { url: string; domain?: string }
  /**
   * Klávesové skratky (10.10) sú zapnuté: príkaz „Klávesové skratky“ a skoky `G` + písmeno
   * pri položkách (ukážu sa, keď má používateľ zapnuté rýchle skratky).
   */
  shortcuts?: { goTo: Record<string, string> }
  /** Texty akcie „nový záznam“ podľa kolekcie (`command.newLabels`). */
  newLabels?: Record<string, string>
}

/** Text položky so zvýraznenou zhodou s dotazom. */
function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((part, i) =>
        part.match ? <strong key={i}>{part.text}</strong> : part.text,
      )}
    </>
  )
}

/**
 * Paleta príkazov (⌘K / Ctrl+K, tlačidlo Hľadať v bočnom paneli): navigácia, globaly,
 * záznamy kolekcií cez REST, akcie „Nový …“ a príkazy (tmavý režim, web). Bez animácie
 *. Natívny modálny `<dialog>` dáva vrstvu nad
 * adminom, `Esc` a inertné pozadie; Tab ostáva v poli (focus trap).
 */
export function CommandPalette({ children, kit }: { children?: ReactNode; kit: CommandKitProps }) {
  const { user } = useAuth()
  const {
    config: { routes },
  } = useConfig()
  const { entities, can, href, adminRoute } = useAdminEntities()
  const go = useAdminNavigate()
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()
  const quick = useQuickShortcuts()
  const format = useFormatKeys()
  const { labels } = kit

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  /** Výsledky z REST a dotaz, ku ktorému patria. */
  const [found, setFound] = useState<{ query: string; groups: CommandGroup[] }>({
    query: '',
    groups: [],
  })
  const [active, setActive] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  /**
   * Akcia vybranej položky sa spustí až po zatvorení palety a vrátení fokusu — navigácia
   * (prípadný dialóg Payloadu „Odísť bez uloženia“) ani prehľad skratiek tak nesúperia
   * s paletou o fokus.
   */
  const afterClose = useRef<(() => void) | null>(null)
  const {
    ref: dialogRef,
    onClick: onDialogClick,
    onClose: onDialogClose,
  } = useModalDialog(open, {
    initialFocus: inputRef,
    onClose: () => {
      setOpen(false)
      setQuery('')
      setDebounced('')
      setFound({ query: '', groups: [] })
      setActive(0)
      const next = afterClose.current
      afterClose.current = null
      next?.()
    },
  })
  const baseId = useId()
  const listId = `${baseId}-list`
  const optionId = (index: number) => `${baseId}-opt-${index}`

  const base = useMemo(
    () =>
      buildStatic({
        entities,
        actions: kit.actions,
        can,
        icons: kit.icons,
        labels,
        href,
        site: kit.site,
        goTo: kit.shortcuts?.goTo,
      }),
    [entities, kit.actions, kit.icons, can, labels, href, kit.site, kit.shortcuts],
  )
  // Navrchu „Nový …“ pre kolekciu, kde práve som (počíta sa len pri otvorenej palete).
  const slug = open ? collectionFromPath(pathname, adminRoute) : null
  const statics = useMemo(
    () => withContext(base, { slug, entities, can, href, labels, newLabels: kit.newLabels }),
    [base, slug, entities, can, href, labels, kit.newLabels],
  )
  const targets = useMemo(
    () => searchTargets(entities, kit.collections, kit.icons),
    [entities, kit.collections, kit.icons],
  )

  const q = query.trim()
  // Vymazané pole platí hneď, nový text až po debounce.
  const term = q ? debounced : ''
  const groups = useMemo(
    () => assembleGroups(filterStatic(statics, q, labels), docGroupsFor(found, q)),
    [statics, q, labels, found],
  )
  const items = useMemo(() => flattenGroups(groups), [groups])
  const indexOf = useMemo(() => new Map(items.map((item, i) => [item.id, i])), [items])
  const activeIndex = items.length ? Math.min(active, items.length - 1) : -1

  // Otvorenie: ⌘K / Ctrl+K kdekoľvek, udalosť z tlačidla Hľadať v bočnom paneli.
  useEffect(() => {
    if (!user) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!isCommandShortcut(e)) return
      e.preventDefault()
      setOpen((value) => !value)
    }
    // Udalosť môže niesť počiatočný dotaz (`{ detail: { query } }`, napr. „Hľadať všade“ v zozname)
    const onOpen = (e: Event) => {
      const initial = (e as CustomEvent<{ query?: unknown } | null>).detail?.query
      if (typeof initial === 'string') setQuery(initial)
      setOpen(true)
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener(COMMAND_OPEN_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener(COMMAND_OPEN_EVENT, onOpen)
    }
  }, [user])

  // Debounce dotazu.
  useEffect(() => {
    if (!q) return
    const timer = window.setTimeout(() => setDebounced(q), kit.debounce)
    return () => window.clearTimeout(timer)
  }, [q, kit.debounce])

  // Hľadanie v kolekciách (REST). Starší dotaz sa zruší.
  useEffect(() => {
    if (!open || !term || targets.length === 0) return
    const controller = new AbortController()
    void Promise.all(
      targets.map(async (target): Promise<CommandGroup | null> => {
        try {
          // Relatívne: admin a API sú na rovnakom origine (serverURL môže byť iná doména webu).
          const url = `${routes.api}/${target.slug}?${searchQuery({
            titleField: target.titleField,
            query: term,
            limit: kit.limit,
          })}`
          const res = await fetch(url, { credentials: 'include', signal: controller.signal })
          if (!res.ok) return null
          const json = (await res.json()) as { docs?: unknown[] }
          return {
            id: `docs:${target.slug}`,
            label: target.label,
            items: docItems(target, json.docs ?? [], href, labels.untitled),
          }
        } catch {
          return null
        }
      }),
    ).then((results) => {
      if (controller.signal.aborted) return
      setFound({ query: term, groups: results.filter((g): g is CommandGroup => Boolean(g)) })
    })
    return () => controller.abort()
  }, [open, term, targets, routes.api, kit.limit, href, labels.untitled])

  // Aktívna položka ostáva viditeľná pri pohybe šípkami.
  useEffect(() => {
    if (!open || activeIndex < 0) return
    document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' })
    // optionId závisí len od baseId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex])

  const close = () => setOpen(false)

  const choose = (index: number, newWindow = false) => {
    const item = items[index]
    if (!item) return
    if (item.external || newWindow) {
      // Hneď, kým platí gesto používateľa (inak by prehliadač okno zablokoval).
      close()
      window.open(item.href, '_blank', 'noopener,noreferrer')
      return
    }
    afterClose.current =
      item.run === 'theme'
        ? () => setTheme(theme === 'dark' ? 'light' : 'dark')
        : item.run === 'shortcuts'
          ? () => window.dispatchEvent(new Event(SHORTCUTS_OPEN_EVENT))
          : () => go(item.href)
    close()
  }

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const next = indexForKey(e.key, activeIndex, items.length)
    if (next !== null) {
      e.preventDefault()
      setActive(next)
      return
    }
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      choose(activeIndex, isNewWindowEnter(e))
      return
    }
    // Jediný fokusovateľný prvok je pole → Tab neodíde z dialógu.
    if (e.key === 'Tab') e.preventDefault()
  }

  if (!user) return <>{children}</>

  const searching = q !== '' && targets.length > 0 && (q !== debounced || found.query !== term)
  const nothing = q !== '' && !searching && groups.every((g) => g.id === 'actions')
  const status = searching
    ? labels.searching
    : nothing
      ? fill(labels.empty, { query: q })
      : q
        ? fill(labels.results, { count: items.length })
        : ''

  return (
    <>
      {children}
      <dialog
        ref={dialogRef}
        className="kit-cmd"
        aria-label={labels.dialog}
        onClick={onDialogClick}
        onClose={onDialogClose}
      >
        {open && (
          <div className="kit-cmd__panel">
            <div className="kit-cmd__in">
              <KitIcon name="search" />
              <input
                ref={inputRef}
                className="kit-cmd__input"
                type="text"
                role="combobox"
                aria-label={labels.placeholder}
                aria-expanded={items.length > 0}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder={labels.placeholder}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(0)
                }}
                onKeyDown={onInputKey}
              />
              {/* Myšou; z klávesnice zatvára Esc (Tab ostáva v poli) */}
              <button
                type="button"
                className="kit-cmd__esc"
                tabIndex={-1}
                aria-label={labels.close}
                onClick={close}
              >
                esc
              </button>
            </div>

            {/* Prázdny stav nad príkazmi, ktoré ostávajú aj bez výsledkov; čítačky ho dostanú cez role=status */}
            {nothing && (
              <p className="kit-cmd__empty" aria-hidden="true">
                {status}
              </p>
            )}
            <div className="kit-cmd__list" id={listId} role="listbox" aria-label={labels.dialog}>
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="kit-cmd__group"
                  role="group"
                  aria-labelledby={`${baseId}-${group.id}`}
                >
                  <div className="kit-cmd__lab" id={`${baseId}-${group.id}`}>
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    const i = indexOf.get(item.id) ?? -1
                    const selected = i === activeIndex
                    return (
                      <div
                        key={item.id}
                        id={optionId(i)}
                        className={selected ? 'kit-cmd__item kit-cmd__item--sel' : 'kit-cmd__item'}
                        role="option"
                        aria-selected={selected}
                        onMouseMove={() => {
                          if (!selected) setActive(i)
                        }}
                        // fokus ostáva v poli
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => choose(i, e.metaKey || e.ctrlKey)}
                      >
                        <KitIcon name={item.icon} />
                        <span className="kit-cmd__text">
                          <Highlighted text={item.label} query={q} />
                        </span>
                        {item.sub && <span className="kit-cmd__sub">{item.sub}</span>}
                        {item.keys && (quick || item.keys === '?') && (
                          <span className="kit-cmd__keys" aria-hidden="true">
                            <KeySteps keys={item.keys} className="kit-cmd__key" />
                          </span>
                        )}
                        {selected && (
                          <kbd className="kit-cmd__enter" aria-hidden="true">
                            ↵
                          </kbd>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>

            <div className="kit-cmd__hints" aria-hidden="true">
              <span>{labels.hintMove}</span>
              <span>{labels.hintOpen}</span>
              <span>{fill(labels.hintNewWindow, { keys: format('mod+enter') })}</span>
            </div>
            <div className="kit-cmd__sr" role="status" aria-live="polite">
              {status}
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
