'use client'

import { Link, useConfig } from '@payloadcms/ui'
import { useCallback, useEffect, useRef, useState } from 'react'

import { CloseIcon, ExpandIcon } from '../list/icons'
import { DownloadIcon, PlayIcon, TargetIcon } from './icons'
import { UsageList } from '../usage/UsageList'
import { MediaFocal } from './MediaFocal'
import { ReplaceFile } from './ReplaceFile'
import { focalText, type MediaPatch, missingAlt } from './model'
import type { AdminKitMediaLabels, MediaItem } from './types'

type Props = {
  altField: string
  items: MediaItem[]
  labels: AdminKitMediaLabels
  /** Po úspešnom uložení: úprava dlaždice a počtov bez načítania stránky (`MediaLibrary`). */
  onSaved: (id: string, patch: MediaPatch) => void
  slug: string
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

/** Uloží polia dokumentu cez REST Payloadu (s cookie prihláseného a jeho oprávneniami). */
const useSave = (slug: string) => {
  const { config } = useConfig()
  return useCallback(
    async (id: string, data: Record<string, unknown>) => {
      const url = `${config.serverURL}${config.routes.api}/${slug}/${encodeURIComponent(id)}?depth=0`
      const res = await fetch(url, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as {
          errors?: Array<{ message?: string; data?: { errors?: Array<{ message?: string }> } }>
        } | null
        const first = json?.errors?.[0]
        throw new Error(first?.data?.errors?.[0]?.message ?? first?.message ?? res.statusText)
      }
    },
    [config.routes.api, config.serverURL, slug],
  )
}

/** Náhľad, ktorý sa po načítaní prelíše cez kostru dlaždice (opacity, nie skok). */
function FadeImg({ className, src }: { className: string; src: string }) {
  const [loaded, setLoaded] = useState(false)
  // Obrázok z cache môže byť hotový ešte pred hydratáciou → onLoad už nepríde.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true)
  }, [])
  return (
    // eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie
    <img
      ref={ref}
      className={className}
      src={src}
      alt=""
      loading="lazy"
      data-loaded={loaded ? '' : undefined}
      onLoad={() => setLoaded(true)}
    />
  )
}

function Thumb({ item, className }: { item: MediaItem; className: string }) {
  if (item.kind === 'video' && item.thumb) {
    return <video className={className} src={item.thumb} muted playsInline preload="metadata" />
  }
  if (item.thumb) {
    return <FadeImg className={className} src={item.thumb} />
  }
  return <span className={className} aria-hidden="true" />
}

function AltEditor({
  item,
  labels,
  save,
}: {
  item: MediaItem
  labels: AdminKitMediaLabels
  save: (data: Record<string, unknown>) => Promise<void>
}) {
  const [value, setValue] = useState(item.alt)
  const [saved, setSaved] = useState(item.alt)
  const [state, setState] = useState<SaveState>('idle')
  const [error, setError] = useState('')
  const filled = value.trim() !== ''
  const id = `kit-media-alt-${item.id}`

  const commit = async () => {
    if (value === saved) return
    setState('saving')
    try {
      await save({ alt: value })
      setSaved(value)
      setState('saved')
    } catch (e) {
      setError(e instanceof Error ? e.message : '')
      setState('error')
    }
  }

  return (
    <div className="kit-media-alt">
      <label className="kit-media-alt__label" htmlFor={id}>
        {labels.alt}
        <span className={filled ? 'kit-media-alt__note' : 'kit-media-alt__note is-missing'}>
          {filled ? labels.altFilled : labels.altMissing}
        </span>
      </label>
      <textarea
        id={id}
        className="kit-media-alt__input"
        rows={2}
        value={value}
        placeholder={labels.altPlaceholder}
        aria-invalid={!filled || state === 'error'}
        aria-describedby={`${id}-help`}
        onChange={(e) => {
          setValue(e.target.value)
          if (state !== 'saving') setState('idle')
        }}
        onBlur={() => void commit()}
      />
      <span id={`${id}-help`} className="kit-media-alt__help" role="status">
        {state === 'saving'
          ? labels.saving
          : state === 'saved'
            ? labels.saved
            : state === 'error'
              ? [labels.saveError, error].filter(Boolean).join(': ')
              : labels.altHelp}
      </span>
    </div>
  )
}

/**
 * Mriežka dlaždíc a detail súboru z boku (`.cms-peek`, rovnaký panel ako rýchly náhľad R4).
 * Dlaždica je tlačidlo: otvorí detail a presunie doň fokus; Esc alebo „×“ ho zatvorí a vráti
 * fokus na dlaždicu. Alt text sa uloží pri opustení poľa, bod záujmu po pustení.
 */
export function MediaGrid({ altField, items, labels, onSaved, slug }: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  const [shownItems, setShownItems] = useState(items)
  const [focalState, setFocalState] = useState<SaveState>('idle')
  const tiles = useRef(new Map<string, HTMLButtonElement>())
  const detail = useRef<HTMLElement>(null)
  const focusDetail = useRef(false)
  const save = useSave(slug)

  // Nový dotaz bez vybraného súboru → detail zmizne (úprava stavu počas vykreslenia).
  if (items !== shownItems) {
    setShownItems(items)
    if (picked && !items.some((i) => i.id === picked)) setPicked(null)
  }
  const item = items.find((i) => i.id === picked)

  const open = (id: string) => {
    focusDetail.current = true
    setFocalState('idle')
    setPicked(id)
  }

  const close = useCallback(() => {
    const id = picked
    setPicked(null)
    if (id) tiles.current.get(id)?.focus()
  }, [picked])

  useEffect(() => {
    if (item && focusDetail.current) {
      focusDetail.current = false
      detail.current?.focus()
    }
  }, [item])

  useEffect(() => {
    if (!item) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [item, close])

  const saveFocal = async (x: number, y: number) => {
    if (!item) return
    setFocalState('saving')
    try {
      await save(item.id, { focalX: x, focalY: y })
      onSaved(item.id, { focal: { x, y } })
      setFocalState('saved')
    } catch {
      setFocalState('error')
    }
  }

  return (
    <>
      <ul className="kit-media-grid" aria-label={labels.view}>
        {items.map((tile) => (
          <li key={tile.id}>
            <button
              ref={(el) => {
                if (el) tiles.current.set(tile.id, el)
                else tiles.current.delete(tile.id)
              }}
              type="button"
              className="kit-media-tile"
              aria-pressed={picked === tile.id}
              onClick={() => open(tile.id)}
            >
              <span className="kit-media-tile__frame">
                <Thumb item={tile} className="kit-media-tile__image" />
                {missingAlt(tile) && (
                  <span className="kit-media-badge kit-media-badge--warn">{labels.noAlt}</span>
                )}
                {tile.kind === 'video' && (
                  <span className="kit-media-badge kit-media-badge--video">
                    <PlayIcon />
                    {labels.video}
                  </span>
                )}
              </span>
              <span className="kit-media-tile__body">
                <span className="kit-media-tile__name">{tile.name}</span>
                <span className="kit-media-tile__meta">{tile.meta}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {item && (
        <>
          <div className="kit-peek-scrim cms-scrim" aria-hidden="true" onClick={close} />
          <aside
            ref={detail}
            className="kit-peek kit-media-detail cms-peek"
            aria-label={`${labels.detail}: ${item.name}`}
            tabIndex={-1}
          >
            <div className="kit-peek__bar">
              <span className="kit-peek__label kit-media-detail__name">{item.name}</span>
              <Link className="kit-peek__open" href={item.href} prefetch={false}>
                <ExpandIcon />
                {labels.openFull}
              </Link>
              <button
                type="button"
                className="kit-peek__close cms-hov"
                aria-label={labels.closeDetail}
                onClick={close}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="kit-peek__body kit-media-detail__body">
              {item.focal && item.preview ? (
                <div className="kit-media-detail__figure">
                  <MediaFocal
                    key={item.id}
                    src={item.preview}
                    initial={item.focal}
                    label={labels.focal}
                    valueText={(x, y) => focalText(labels.focalValue, x, y)}
                    describedBy={`kit-media-focal-${item.id}`}
                    onCommit={(x, y) => void saveFocal(x, y)}
                  />
                  <span
                    id={`kit-media-focal-${item.id}`}
                    className="kit-media-detail__hint"
                    role="status"
                  >
                    <TargetIcon />
                    {focalState === 'saving'
                      ? labels.saving
                      : focalState === 'saved'
                        ? labels.saved
                        : focalState === 'error'
                          ? labels.saveError
                          : labels.focalHint}
                  </span>
                </div>
              ) : item.kind === 'video' && item.preview ? (
                <video
                  className="kit-media-detail__video"
                  src={item.preview}
                  controls
                  muted
                  playsInline
                  preload="metadata"
                />
              ) : (
                <span className="kit-media-detail__empty" aria-hidden="true" />
              )}

              {item.kind === 'image' && (
                <AltEditor
                  key={`${item.id}:${altField}`}
                  item={item}
                  labels={labels}
                  save={async (data) => {
                    await save(item.id, { [altField]: data.alt })
                    onSaved(item.id, { alt: String(data.alt ?? '') })
                  }}
                />
              )}

              <dl className="kit-peek__props kit-media-detail__props">
                {item.dimensions && (
                  <div>
                    <dt>{labels.dimensions}</dt>
                    <dd className="kit-media-num">{item.dimensions}</dd>
                  </div>
                )}
                {item.size && (
                  <div>
                    <dt>{labels.size}</dt>
                    <dd className="kit-media-num">{item.size}</dd>
                  </div>
                )}
                {item.uploaded && (
                  <div>
                    <dt>{labels.uploaded}</dt>
                    <dd>{item.uploaded}</dd>
                  </div>
                )}
                {item.widths.length > 0 && (
                  <div>
                    <dt>{labels.versions}</dt>
                    <dd className="kit-media-versions">
                      {item.widths.map((w) => (
                        <span key={w} className="kit-media-version">
                          {w}
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>

              {/* záznam: Použité na webe — bez usage pre médiá sa nevykreslí */}
              <UsageList collection={slug} id={item.id} />

              <div className="kit-media-detail__actions">
                {item.url && (
                  <a className="kit-media-detail__action" href={item.url} download={item.name}>
                    <DownloadIcon />
                    {labels.download}
                  </a>
                )}
                <ReplaceFile key={item.id} id={item.id} slug={slug} labels={labels} />
              </div>
            </div>
          </aside>
        </>
      )}
    </>
  )
}
