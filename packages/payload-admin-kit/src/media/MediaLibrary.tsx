'use client'

import { DefaultListView, useListDrawerContext, useListQuery } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import type { ListViewClientProps } from 'payload'
import { type KeyboardEvent, useCallback, useMemo, useRef, useState } from 'react'

import { GalleryIcon, TableIcon } from '../list/icons'
import type { ListView } from '../list/types'
import { useListView } from '../list/useListView'
import { MediaGrid } from './MediaGrid'
import { type MediaPatch, mediaFilterOf, mediaWhere, patchMedia } from './model'
import type { AdminKitMediaLabels, MediaCounts, MediaFilter, MediaItem } from './types'

type Props = ListViewClientProps & {
  altField: string
  counts: MediaCounts
  items: MediaItem[]
  labels: AdminKitMediaLabels
  /** Zobrazenie, s ktorým server stránku vykreslil (cookie, inak mriežka); dlaždice načítal
   * len v mriežke. */
  serverView: ListView
  summary?: string
}

const VIEWS: ListView[] = ['gallery', 'table']

function Toolbar({
  altField,
  counts,
  labels,
  onViewChange,
  view,
}: {
  altField: string
  counts: MediaCounts
  labels: AdminKitMediaLabels
  onViewChange: (view: ListView) => void
  view: ListView
}) {
  const { handleWhereChange, query } = useListQuery()
  const radios = useRef<Array<HTMLButtonElement | null>>([])
  const active = mediaFilterOf(query?.where, altField)

  const onRadioKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (index + step + VIEWS.length) % VIEWS.length
    onViewChange(VIEWS[next])
    radios.current[next]?.focus()
  }

  // Typy, ktoré v knižnici nie sú, sa neukazujú (napr. Dokumenty · 0); aktívny ostáva vždy.
  const filters: Array<{ key: MediaFilter; label: string; count?: number }> = counts
    ? [
        { key: 'all' as const, label: labels.all },
        { key: 'image' as const, label: labels.images, count: counts.image },
        { key: 'video' as const, label: labels.videos, count: counts.video },
        { key: 'document' as const, label: labels.documents, count: counts.document },
        { key: 'noAlt' as const, label: labels.noAlt, count: counts.noAlt },
      ].filter((f) => f.key === 'all' || f.key === active || (f.count ?? 0) > 0)
    : []

  return (
    <div className="kit-list-toolbar kit-media-toolbar">
      {filters.length > 1 && (
        <div className="kit-chips" role="group" aria-label={labels.filter}>
          {filters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              className={filter.key === 'noAlt' ? 'kit-chip kit-chip--warn' : 'kit-chip'}
              aria-pressed={active === filter.key}
              onClick={() => void handleWhereChange?.(mediaWhere(filter.key, altField))}
            >
              {filter.key === 'noAlt' && <span className="kit-chip__dot" aria-hidden="true" />}
              {filter.label}
              {filter.count === undefined ? '' : ` · ${filter.count}`}
            </button>
          ))}
        </div>
      )}
      <div
        className="kit-segment kit-media-toolbar__view"
        role="radiogroup"
        aria-label={labels.view}
      >
        {VIEWS.map((key, i) => (
          <button
            key={key}
            ref={(el) => {
              radios.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={view === key}
            aria-label={key === 'gallery' ? labels.grid : labels.table}
            tabIndex={view === key ? 0 : -1}
            className="kit-segment__item"
            onClick={() => onViewChange(key)}
            onKeyDown={(event) => onRadioKey(event, i)}
          >
            {key === 'gallery' ? <GalleryIcon /> : <TableIcon />}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * Uložené zmeny z detailu ako úprava dlaždíc a počtov v prehliadači — bez načítania celej
 * stránky (súhrn = 6 dotazov). Nové dáta zo servera zmeny zahodia (už ich obsahujú). Keď
 * aktívny filter závisí od alt textu („Bez popisu“), zoznam sa po zmene popisu načíta znova,
 * aby súbor z filtra zmizol.
 */
const useMediaPatches = (items: MediaItem[], counts: MediaCounts, altField: string) => {
  const router = useRouter()
  const { query } = useListQuery()
  const [state, setState] = useState<{ items: MediaItem[]; patches: Record<string, MediaPatch> }>({
    items,
    patches: {},
  })
  // Nové props zo servera (navigácia, refresh) → bez lokálnych zmien (úprava počas renderu,
  // React tento render zahodí a vykreslí znova s novým stavom).
  if (state.items !== items) setState({ items, patches: {} })
  const { patches } = state

  const patched = useMemo(() => patchMedia(items, counts, patches), [items, counts, patches])
  // Členstvo vo filtri „Bez popisu“ závisí od upravovaného poľa → po zmene popisu načítať znova.
  const filterByAlt = mediaFilterOf(query?.where, altField) === 'noAlt'

  const onSaved = useCallback(
    (id: string, patch: MediaPatch) => {
      setState((prev) => ({
        items: prev.items,
        patches: { ...prev.patches, [id]: { ...prev.patches[id], ...patch } },
      }))
      if (filterByAlt && patch.alt !== undefined) router.refresh()
    },
    [filterByAlt, router],
  )

  return { ...patched, dirty: Object.keys(patches).length > 0, onSaved }
}

/**
 * Knižnica médií nad List view Payloadu: filtre typu, prepínač mriežka /
 * tabuľka (voľba v cookie ako pri galérii R4) a mriežka s detailom. V drawri výberu
 * (pole upload → „Vybrať z existujúcich“) ostáva tabuľka Payloadu.
 */
export function MediaLibrary({
  altField,
  counts,
  items,
  labels,
  serverView,
  summary,
  ...listProps
}: Props) {
  const { isInDrawer } = useListDrawerContext()
  const slug = listProps.collectionSlug
  const patched = useMediaPatches(items, counts, altField)
  // Tabuľku Payloadu vykreslil server pred úpravami v mriežke → `stale`.
  const { view, shown, pending, setView } = useListView({
    slug,
    serverView,
    stale: patched.dirty,
  })

  if (isInDrawer) return <DefaultListView {...listProps} />

  return (
    <div className="kit-list kit-media" data-view={shown} aria-busy={pending || undefined}>
      <DefaultListView
        {...listProps}
        Description={
          listProps.Description ??
          (summary ? <p className="view-description">{summary}</p> : undefined)
        }
        BeforeListTable={
          <>
            {listProps.BeforeListTable}
            <Toolbar
              altField={altField}
              counts={patched.counts}
              labels={labels}
              onViewChange={setView}
              view={view}
            />
          </>
        }
        Table={
          shown === 'gallery' ? (
            <MediaGrid
              altField={altField}
              items={patched.items}
              labels={labels}
              onSaved={patched.onSaved}
              slug={slug}
            />
          ) : (
            listProps.Table
          )
        }
      />
    </div>
  )
}
