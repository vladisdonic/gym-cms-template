'use client'

import { useConfig } from '@payloadcms/ui'
import { useEffect, useId, useRef, useState } from 'react'

import { Person } from '../Pill'
import { imageSrc, valueAt } from '../values'
import { CellPopover, moveOptionFocus } from './Popover'
import { type CellEditTarget, useCellEdit } from './useCellEdit'

export type RelationPerson = { id: number | string; name: string; src?: string }

type Props = CellEditTarget & {
  /** Po úspešnom uložení (peek si dokument načíta znova). */
  onSaved?: () => void
  /** Prepojený dokument pri vykreslení (meno a fotka zo servera). */
  current: RelationPerson | null
  label: string
  relationTo: string
  titleField: string
  imagePath?: string
  required?: boolean
}

const SEARCH_DELAY = 200
const LIMIT = 20

type Doc = Record<string, unknown>

/**
 * Výber prepojeného dokumentu v bunke, napr. tréner termínu: hľadanie v cieľovej
 * kolekcii s oprávneniami prihláseného (REST `find`), avatar a meno. Len jeden vzťah na jednu
 * kolekciu (nie `hasMany` ani viac kolekcií).
 */
export function RelationEditor({
  current,
  label,
  relationTo,
  titleField,
  imagePath,
  required,
  onSaved,
  ...target
}: Props) {
  const {
    config: { serverURL, routes },
  } = useConfig()
  // Hodnota bunky je id (porovnanie so serverom), osoba sa drží zvlášť.
  const edit = useCellEdit(target, current?.id ?? null, { onSaved })
  const [picked, setPicked] = useState<RelationPerson | null>(null)
  const person =
    edit.value === null
      ? null
      : picked?.id === edit.value
        ? picked
        : current?.id === edit.value
          ? current
          : null

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<RelationPerson[] | null>(null)
  const anchor = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({
        limit: String(LIMIT),
        depth: imagePath ? '1' : '0',
        sort: titleField,
        [`select[${titleField}]`]: 'true',
      })
      if (imagePath) params.set(`select[${imagePath.split('.')[0]}]`, 'true')
      if (query.trim()) params.set(`where[${titleField}][like]`, query.trim())
      try {
        const res = await fetch(`${serverURL ?? ''}${routes.api}/${relationTo}?${params}`, {
          credentials: 'include',
          signal: controller.signal,
        })
        const body = (await res.json()) as { docs?: Doc[] }
        setResults(
          (body.docs ?? []).map((doc) => ({
            id: doc.id as number | string,
            name: String(valueAt(doc, titleField) ?? doc.id),
            src: imagePath ? imageSrc(valueAt(doc, imagePath)) : undefined,
          })),
        )
      } catch {
        if (!controller.signal.aborted) setResults([])
      }
    }, SEARCH_DELAY)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [open, query, relationTo, routes.api, serverURL, titleField, imagePath])

  const display = person ? <Person name={person.name} src={person.src} /> : null
  if (!edit.editable) return display ? <span className="kit-people">{display}</span> : null

  const close = () => {
    setOpen(false)
    setQuery('')
    setResults(null)
  }

  const choose = (next: RelationPerson | null) => {
    close()
    anchor.current?.focus()
    if ((next?.id ?? null) === edit.value) return
    setPicked(next)
    void edit.save(next?.id ?? null)
  }

  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="kit-cell-edit"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${edit.labels.change}: ${label}${person ? ` (${person.name})` : ''}`}
        aria-busy={edit.saving || undefined}
        onClick={(event) => {
          event.stopPropagation()
          if (open) close()
          else setOpen(true)
        }}
      >
        {display ?? (
          <span className="kit-cell-edit__empty" aria-hidden="true">
            —
          </span>
        )}
      </button>
      {open && (
        <CellPopover anchor={anchor} label={label} onClose={close}>
          <input
            type="search"
            className="kit-popover__search"
            placeholder={edit.labels.search}
            aria-label={`${label}: ${edit.labels.search}`}
            aria-controls={listId}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                list.current?.querySelector<HTMLElement>('[role="option"]')?.focus()
              }
            }}
          />
          <div
            ref={list}
            id={listId}
            role="listbox"
            aria-label={label}
            aria-busy={results === null || undefined}
            className="kit-options"
            onKeyDown={(event) => {
              if (moveOptionFocus(list.current, event.key)) event.preventDefault()
            }}
          >
            {!required && !query && (
              <button
                type="button"
                role="option"
                aria-selected={edit.value === null}
                tabIndex={-1}
                className="kit-option"
                onClick={() => choose(null)}
              >
                <span className="kit-option__none">{edit.labels.none}</span>
              </button>
            )}
            {results === null ? (
              <p className="kit-options__note">{edit.labels.loading}</p>
            ) : results.length === 0 ? (
              <p className="kit-options__note">{edit.labels.noResults}</p>
            ) : (
              results.map((r) => (
                <button
                  key={String(r.id)}
                  type="button"
                  role="option"
                  aria-selected={r.id === edit.value}
                  tabIndex={-1}
                  className="kit-option"
                  onClick={() => choose(r)}
                >
                  <Person name={r.name} src={r.src} />
                </button>
              ))
            )}
          </div>
        </CellPopover>
      )}
    </>
  )
}
