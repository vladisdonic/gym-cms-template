'use client'

import { useListQuery, usePreferences } from '@payloadcms/ui'
import { type FormEvent, useEffect, useRef, useState } from 'react'

import { CellPopover, moveOptionFocus } from '../cells/edit/Popover'
import { kitToast } from '../states/toast'
import { chipsToWhere } from './filters'
import { MoreIcon } from './icons'
import type { AdminKitListLabels, ListView, StatusCounts } from './types'
import {
  emptyViewsPreference,
  mergeViews,
  type ParsedQuery,
  parseViewsPreference,
  type SavedView,
  type ShownView,
  statusOfView,
  viewFromQuery,
  type ViewsPreference,
  viewsPreferenceKey,
} from './views'

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export type SavedViews = {
  pref: ViewsPreference
  views: ShownView[]
  store: (next: ViewsPreference) => void
}

/** Pohľady kolekcie: predvolené z configu + osobné z Payload preferences. */
export const useSavedViews = (
  collection: string,
  defaults: SavedView[],
  labels: AdminKitListLabels,
): SavedViews => {
  const { getPreference, setPreference } = usePreferences()
  const key = viewsPreferenceKey(collection)
  const [pref, setPref] = useState<ViewsPreference>(emptyViewsPreference)

  useEffect(() => {
    let alive = true
    getPreference<unknown>(key)
      .then((value) => {
        if (alive) setPref(parseViewsPreference(value))
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [getPreference, key])

  return {
    pref,
    views: mergeViews(defaults, pref),
    store: (next) => {
      setPref(next)
      void setPreference(key, next).catch(() => kitToast.error(labels.actionError))
    },
  }
}

type Popover = { kind: 'menu'; id: string } | { kind: 'rename'; id: string }

/**
 * Záložky pohľadov nad zoznamom. Klik použije filtre, radenie a zobrazenie pohľadu;
 * aktívna je záložka, ktorej filtre zodpovedajú aktuálnemu dotazu.
 */
export function ViewTabs({
  saved,
  active,
  labels,
  counts,
  timeZone,
  onViewChange,
}: {
  saved: SavedViews
  active: SavedView | null
  labels: AdminKitListLabels
  counts: StatusCounts
  timeZone?: string
  onViewChange?: (view: ListView) => void
}) {
  const { refineListData } = useListQuery()
  const { pref, views, store } = saved
  const [popover, setPopover] = useState<Popover | null>(null)
  // „⋯“ má len aktívna záložka → jeden ref.
  const menuRef = useRef<HTMLButtonElement>(null)

  const apply = (view: SavedView) => {
    void refineListData?.({
      where: chipsToWhere(view.filters, { timeZone, now: new Date() }),
      ...(view.sort ? { sort: view.sort } : {}),
      page: 1,
    })
    if (view.view) onViewChange?.(view.view)
  }

  const countOf = (view: ShownView) => {
    const status = statusOfView(view)
    if (!counts || !status) return undefined
    return status === 'all' ? counts.all : counts[status]
  }

  if (views.length === 0 && pref.hidden.length === 0) return null
  const current = popover ? views.find((v) => v.id === popover.id) : undefined

  return (
    <div className="kit-views" role="group" aria-label={labels.views}>
      {views.map((view) => {
        const count = countOf(view)
        const isActive = active?.id === view.id
        return (
          <span key={view.id} className="kit-view" data-active={isActive || undefined}>
            <button
              type="button"
              className="kit-chip kit-view__tab"
              aria-pressed={isActive}
              onClick={() => apply(view)}
            >
              {view.label}
              {count === undefined ? '' : ` · ${count}`}
            </button>
            {isActive && (
              <button
                ref={menuRef}
                type="button"
                className="kit-view__menu"
                aria-label={`${labels.viewActions}: ${view.label}`}
                aria-haspopup="menu"
                aria-expanded={popover?.kind === 'menu' && popover.id === view.id}
                onClick={() => setPopover({ kind: 'menu', id: view.id })}
              >
                <MoreIcon />
              </button>
            )}
          </span>
        )
      })}

      {pref.hidden.length > 0 && (
        // Vždy po ruke, aj keď je skrytá každá záložka (menu má len aktívna).
        <button
          type="button"
          className="kit-filter-add kit-view__restore"
          onClick={() => store({ ...pref, hidden: [] })}
        >
          {labels.restoreViews.replace('{n}', String(pref.hidden.length))}
        </button>
      )}

      {popover?.kind === 'menu' && current && (
        <CellPopover
          anchor={menuRef}
          label={labels.viewActions}
          onClose={() => setPopover(null)}
          width={220}
        >
          <ViewMenu
            view={current}
            labels={labels}
            onRename={() => setPopover({ kind: 'rename', id: current.id })}
            onDelete={() => {
              store({ ...pref, custom: pref.custom.filter((v) => v.id !== current.id) })
              setPopover(null)
            }}
            onHide={() => {
              store({ ...pref, hidden: [...pref.hidden, current.id] })
              setPopover(null)
            }}
          />
        </CellPopover>
      )}

      {popover?.kind === 'rename' && current && (
        <CellPopover
          anchor={menuRef}
          label={labels.renameView}
          onClose={() => setPopover(null)}
          width={260}
        >
          <NameForm
            labels={labels}
            initial={current.label}
            onSubmit={(label) => {
              store({
                ...pref,
                custom: pref.custom.map((v) => (v.id === current.id ? { ...v, label } : v)),
              })
              setPopover(null)
            }}
          />
        </CellPopover>
      )}
    </div>
  )
}

/** „Uložiť ako pohľad“ za filtrami, z ktorých pohľad vzniká (osobný pohľad v preferenciách). */
export function SaveView({
  saved,
  query,
  labels,
}: {
  saved: SavedViews
  query: ParsedQuery
  labels: AdminKitListLabels
}) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="kit-filter-add kit-view__save"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        {labels.saveView}
      </button>
      {open && (
        <CellPopover
          anchor={anchor}
          label={labels.saveView}
          onClose={() => setOpen(false)}
          width={260}
        >
          <NameForm
            labels={labels}
            initial=""
            onSubmit={(label) => {
              saved.store({
                ...saved.pref,
                custom: [...saved.pref.custom, viewFromQuery(label, query, newId())],
              })
              setOpen(false)
            }}
          />
        </CellPopover>
      )}
    </>
  )
}

function NameForm({
  labels,
  initial,
  onSubmit,
}: {
  labels: AdminKitListLabels
  initial: string
  onSubmit: (label: string) => void
}) {
  const [value, setValue] = useState(initial)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (value.trim()) onSubmit(value.trim())
  }
  return (
    <form className="kit-filter-form" onSubmit={submit}>
      <input
        className="kit-popover__search"
        aria-label={labels.viewName}
        placeholder={labels.viewName}
        maxLength={40}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit" className="kit-filter-form__apply" disabled={!value.trim()}>
        {labels.save}
      </button>
    </form>
  )
}

function ViewMenu({
  view,
  labels,
  onRename,
  onDelete,
  onHide,
}: {
  view: ShownView
  labels: AdminKitListLabels
  onRename: () => void
  onDelete: () => void
  onHide: () => void
}) {
  const menu = useRef<HTMLDivElement>(null)
  const items = view.own
    ? [
        { key: 'rename', label: labels.renameView, onClick: onRename },
        { key: 'delete', label: labels.deleteView, onClick: onDelete, danger: true },
      ]
    : [{ key: 'hide', label: labels.hideView, onClick: onHide }]
  return (
    <div
      ref={menu}
      role="menu"
      aria-label={labels.viewActions}
      className="kit-options"
      onKeyDown={(event) => {
        if (moveOptionFocus(menu.current, event.key, 'menuitem')) event.preventDefault()
      }}
    >
      {items.map((item, index) => (
        <button
          key={item.key}
          type="button"
          role="menuitem"
          tabIndex={index === 0 ? 0 : -1}
          className={
            'danger' in item && item.danger ? 'kit-option kit-option--danger' : 'kit-option'
          }
          onClick={item.onClick}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
