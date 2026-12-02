'use client'

import { Link, useConfig, useListQuery } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'

import { DateEditor } from '../cells/edit/DateEditor'
import { RelationEditor } from '../cells/edit/RelationEditor'
import { SelectEditor } from '../cells/edit/SelectEditor'
import { TextEditor } from '../cells/edit/TextEditor'
import { ToggleEditor } from '../cells/edit/ToggleEditor'
import { defaultToggleLabels } from '../cells/labels'
import { Person, StatusPill } from '../cells/Pill'
import { statusView } from '../cells/status'
import type { DocStatus, StatusLabels } from '../cells/types'
import { imageSrc, relationId, valueAt } from '../cells/values'
import { CloseIcon, ExpandIcon } from './icons'
import type { PeekField } from './peekFields'
import type { AdminKitListLabels, GalleryItem } from './types'

type Doc = Record<string, unknown>

type Opened = { id: string; summary?: GalleryItem; returnFocus?: HTMLElement | null }

type PeekApi = {
  /** Id otvoreného záznamu. */
  current: string | null
  open: (opened: Opened) => void
  close: () => void
  /** Kolekcia má upraviteľné vlastnosti (akcia „Náhľad“ v tabuľke). */
  editable: boolean
}

const PeekContext = createContext<PeekApi | null>(null)

/** Peek zoznamu kitu, alebo `null` mimo neho (napr. galéria v teste). */
export const usePeek = () => useContext(PeekContext)

export type PeekConfig = {
  fields: PeekField[]
  /** `select` dotazu (peek, titulok, obrázok, stav). */
  select: string[]
  titleField: string
  /** Obrázok (upload) pri otvorení z tabuľky, napr. `cover.image`. */
  imagePath?: string
}

type Props = {
  children: ReactNode
  collection: string
  config: PeekConfig
  labels: AdminKitListLabels
  statusLabels: StatusLabels
  /** Stav riadkov zo zoznamu (`changed` vie len zoznam Payloadu, nie dokument). */
  statuses: Record<string, DocStatus>
}

/**
 * Rýchly náhľad z boku pre galériu aj tabuľku. Obrázok, titulok a stav ukáže hneď
 * (z karty), vlastnosti z \`workspace.peek\` po načítaní dokumentu a dajú sa upraviť tými istými
 * editormi ako bunky; po uložení sa dokument načíta znova. Esc alebo „×“ ho zavrie a vráti
 * fokus tam, odkiaľ sa otvoril (keď riadok po zmene zmizol, na zoznam).
 */
export function PeekProvider({
  children,
  collection,
  config,
  labels,
  statusLabels,
  statuses,
}: Props) {
  const [opened, setOpened] = useState<Opened | null>(null)

  const close = useCallback(() => {
    const target = opened?.returnFocus
    setOpened(null)
    if (target?.isConnected) target.focus()
    // Riadok po zmene z filtra zmizol: fokus na zoznam (má tabIndex -1).
    else document.querySelector<HTMLElement>('.kit-list')?.focus({ preventScroll: true })
  }, [opened])

  const api: PeekApi = {
    current: opened?.id ?? null,
    open: setOpened,
    close,
    editable: config.fields.length > 0,
  }

  return (
    <PeekContext.Provider value={api}>
      {children}
      {opened && (
        <PeekPanel
          key={opened.id}
          collection={collection}
          config={config}
          labels={labels}
          opened={opened}
          status={statuses[opened.id] ?? opened.summary?.status}
          statusLabels={statusLabels}
          onClose={close}
        />
      )}
    </PeekContext.Provider>
  )
}

function Thumb({ src, className }: { src?: string; className: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie
    <img className={className} src={src} alt="" loading="lazy" />
  ) : (
    <span className={className} aria-hidden="true" />
  )
}

function PeekPanel({
  collection,
  config,
  labels,
  opened,
  status,
  statusLabels,
  onClose,
}: {
  collection: string
  config: PeekConfig
  labels: AdminKitListLabels
  opened: Opened
  status?: DocStatus
  statusLabels: StatusLabels
  onClose: () => void
}) {
  const {
    config: { routes, serverURL },
  } = useConfig()
  const panel = useRef<HTMLElement>(null)
  const [doc, setDoc] = useState<Doc | null>(null)
  const [failed, setFailed] = useState(false)
  const [version, setVersion] = useState(0)
  const { id, summary } = opened

  // Dokument len s poľami peeku; pri inom riadku (kľúč panela) sa starý dotaz zahodí.
  // Závislosti sú hodnoty, nie objekt `config`: ten je po každom obnovení zoznamu nový.
  const select = config.select.join(',')
  const hasFields = config.fields.length > 0
  const hasSummary = Boolean(summary)
  // Úprava toho istého záznamu mimo peeku (bunka, hromadná akcia) → zoznam ho po obnovení
  // vráti s novým `updatedAt` → peek sa načíta znova.
  const { data } = useListQuery()
  const rowVersion = data?.docs?.find((doc) => String((doc as { id?: unknown }).id) === id)
    ?.updatedAt as string | undefined
  useEffect(() => {
    if (!hasFields && hasSummary) return
    const controller = new AbortController()
    const params = new URLSearchParams({ draft: 'true', depth: '2' })
    for (const key of select.split(',')) if (key) params.set(`select[${key}]`, 'true')
    fetch(`${serverURL ?? ''}${routes.api}/${collection}/${encodeURIComponent(id)}?${params}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status))
        setDoc((await res.json()) as Doc)
        setFailed(false)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        // Bez starých editorov pod chybou (napr. záznam medzitým zmazaný).
        setDoc(null)
        setFailed(true)
      })
    return () => controller.abort()
  }, [collection, select, hasFields, hasSummary, id, routes.api, serverURL, version, rowVersion])

  useEffect(() => {
    panel.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const titleValue = doc ? valueAt(doc, config.titleField) : undefined
  const title =
    summary?.title ??
    (typeof titleValue === 'string' || typeof titleValue === 'number' ? String(titleValue) : id)
  const image =
    summary?.image ??
    (doc && config.imagePath ? imageSrc(valueAt(doc, config.imagePath)) : undefined)
  const href = formatAdminURL({
    adminRoute: routes.admin,
    path: `/collections/${collection}/${encodeURIComponent(id)}`,
  })
  const reload = () => setVersion((v) => v + 1)
  const own = new Set(config.fields.map((f) => f.name))

  return (
    <>
      <div className="kit-peek-scrim cms-scrim" aria-hidden="true" onClick={onClose} />
      <aside
        ref={panel}
        className="kit-peek cms-peek"
        aria-label={`${labels.peek}: ${title}`}
        tabIndex={-1}
      >
        <div className="kit-peek__bar">
          <span className="kit-peek__label">{labels.peek}</span>
          <Link className="kit-peek__open" href={href} prefetch={false}>
            <ExpandIcon />
            {labels.openFull}
          </Link>
          <button
            type="button"
            className="kit-peek__close cms-hov"
            aria-label={labels.closePeek}
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="kit-peek__body">
          {(summary || config.imagePath) && <Thumb src={image} className="kit-peek__image" />}
          <h2 className="kit-peek__title">{title}</h2>
          <dl className="kit-peek__props">
            {status && (
              <div>
                <dt>{labels.status}</dt>
                <dd>
                  <StatusPill tone={statusView(status, statusLabels).tone}>
                    {statusLabels[status]}
                  </StatusPill>
                </dd>
              </div>
            )}
            {config.fields.map((field) => (
              <div key={field.name}>
                <dt>{field.label}</dt>
                <dd>
                  {doc ? (
                    <PeekEditor
                      collection={collection}
                      doc={doc}
                      field={field}
                      id={id}
                      status={status}
                      onSaved={reload}
                    />
                  ) : failed ? null : (
                    <span className="kit-peek__loading">{labels.loading}</span>
                  )}
                </dd>
              </div>
            ))}
            {summary?.category && !own.has('category') && (
              <div>
                <dt>{labels.category}</dt>
                <dd>
                  <span className="kit-peek__chip">{summary.category}</span>
                </dd>
              </div>
            )}
            {summary?.author && !own.has('author') && (
              <div>
                <dt>{labels.author}</dt>
                <dd>
                  <Person name={summary.author} />
                </dd>
              </div>
            )}
            {summary?.date && config.fields.every((f) => f.kind !== 'date') && (
              <div>
                <dt>{labels.date}</dt>
                <dd>{summary.date}</dd>
              </div>
            )}
            {summary?.url && (
              <div>
                <dt>{labels.url}</dt>
                <dd className="kit-peek__url">{summary.url}</dd>
              </div>
            )}
          </dl>
          {failed && (
            <p className="kit-peek__error" role="alert">
              {labels.loadError}
            </p>
          )}
          {summary?.excerpt && (
            <>
              <hr className="kit-peek__rule" />
              <p className="kit-peek__excerpt">{summary.excerpt}</p>
            </>
          )}
        </div>
      </aside>
    </>
  )
}

function PeekEditor({
  collection,
  doc,
  field,
  id,
  status,
  onSaved,
}: {
  collection: string
  doc: Doc
  field: PeekField
  id: string
  status?: DocStatus
  onSaved: () => void
}) {
  const value = doc[field.name]
  const target = { collection, id, field: field.name, status, onSaved }
  switch (field.kind) {
    case 'toggle':
      return (
        <ToggleEditor
          {...target}
          value={value === true}
          label={field.label}
          labels={defaultToggleLabels}
        />
      )
    case 'select':
      return (
        <SelectEditor
          {...target}
          value={typeof value === 'string' && value !== '' ? value : null}
          label={field.label}
          options={field.options}
          required={field.required}
        />
      )
    case 'relation': {
      const relId = relationId(value)
      const name = value && typeof value === 'object' ? valueAt(value, field.titleField) : undefined
      return (
        <RelationEditor
          {...target}
          current={
            relId === undefined
              ? null
              : {
                  id: relId,
                  name: name === undefined || name === null ? String(relId) : String(name),
                  src: field.imagePath ? imageSrc(valueAt(value, field.imagePath)) : undefined,
                }
          }
          label={field.label}
          relationTo={field.relationTo}
          titleField={field.titleField}
          imagePath={field.imagePath}
          required={field.required}
        />
      )
    }
    case 'date':
      return (
        <DateEditor
          {...target}
          value={typeof value === 'string' && value !== '' ? value : null}
          label={field.label}
          required={field.required}
          timeZone={field.timeZone}
        />
      )
    case 'text':
      return (
        <TextEditor
          {...target}
          value={typeof value === 'string' || typeof value === 'number' ? value : null}
          label={field.label}
          required={field.required}
          number={field.number}
        />
      )
  }
}
