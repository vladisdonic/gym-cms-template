'use client'

import {
  Link,
  PublishButton as PayloadPublishButton,
  useConfig,
  useDocumentInfo,
  useDocumentTitle,
  useForm,
  useTranslation,
} from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'

import { revealField } from '../field-focus/dom'
import { KitIcon } from '../shared/icons'
import { Kbd } from '../shortcuts/Kbd'
import { findField, type KitBlocksMap, type KitField } from '../field-focus/model'
import {
  changedCount,
  changedFields,
  compareHref,
  dataFields,
  isFilled,
  publicUrl,
  valueAt,
} from './model'
import type { PublishKitProps } from './types'

/** Výsledok kontroly; `path` = prvé prázdne pole (Doplniť ho otvorí). */
type Check = { label: string; ok: boolean; path?: string }

type Diff =
  | { state: 'loading' }
  | { state: 'first' }
  | { state: 'error' }
  | { state: 'ready'; changed: string[]; href?: string }

type VersionDoc = { id: string | number; version?: Record<string, unknown> }

/** Najnovšia verzia dokumentu (voliteľne len publikovaná) cez REST Payloadu. */
const latestVersion = async (
  api: string,
  collection: string,
  id: string | number,
  published: boolean,
  signal: AbortSignal,
): Promise<VersionDoc | undefined> => {
  const query = new URLSearchParams({
    'where[parent][equals]': String(id),
    sort: '-updatedAt',
    limit: '1',
    depth: '0',
  })
  if (published) query.set('where[version._status][equals]', 'published')
  const res = await fetch(
    formatAdminURL({ apiRoute: api, path: `/${collection}/versions?${query}` }),
    {
      credentials: 'include',
      signal,
    },
  )
  if (!res.ok) throw new Error(String(res.status))
  const body = (await res.json()) as { docs?: VersionDoc[] }
  return body.docs?.[0]
}

const CheckIcon = ({ ok }: { ok: boolean }) =>
  ok ? (
    <span className="kit-publish__check-icon" aria-hidden="true">
      <svg viewBox="0 0 16 16">
        <path d="m3.5 8.5 3 3 6-7" />
      </svg>
    </span>
  ) : (
    <span className="kit-publish__check-icon kit-publish__check-icon--warn" aria-hidden="true">
      !
    </span>
  )

/**
 * Tlačidlo „Publikovať“ s dialógom: kontrola pred publikovaním,
 * súhrn zmien oproti webu a odkaz na porovnanie verzií. Publikuje Payloadovo tlačidlo
 * (`PublishButton` z `@payloadcms/ui`) — kit len zachytí jeho klik a po potvrdení ho zopakuje,
 * takže stav tlačidla, validácia, ⌘S a autosave ostávajú Payloadu.
 * Naplánovanie nie je: rozhodnutie 2026-11-16.
 */
export function PublishButton({ kit }: { kit: PublishKitProps }) {
  const { id, collectionSlug, docConfig, hasPublishedDoc } = useDocumentInfo()
  const { title } = useDocumentTitle()
  const { getData, getDataByPath } = useForm()
  const { i18n } = useTranslation()
  const {
    config: { routes, blocksMap },
  } = useConfig()

  const wrap = useRef<HTMLSpanElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const confirm = useRef<HTMLButtonElement>(null)
  const confirmed = useRef(false)
  const [open, setOpen] = useState(false)
  // Po prvom otvorení ostane <dialog> v DOM, aby zatvorenie mohlo doznieť (návrhu:
  // dialóg odchádza rovnakou cestou, ako prišiel — CSS `allow-discrete` v publish.css).
  const [mounted, setMounted] = useState(false)
  const [checks, setChecks] = useState<Check[]>([])
  const [diff, setDiff] = useState<Diff>({ state: 'loading' })
  const [address, setAddress] = useState('')
  const titleId = useId()

  const fields = (docConfig?.fields ?? []) as unknown as KitField[]

  // Klik na tlačidlo Payloadu otvorí dialóg (zachytené v capture fáze, pred jeho onClick).
  const onClickCapture = (event: React.MouseEvent) => {
    if (confirmed.current) return
    const button = (event.target as Element).closest<HTMLButtonElement>('#action-save')
    if (!button || button.disabled) return
    event.preventDefault()
    event.stopPropagation()
    const data = getData()
    setChecks(
      kit.checks.map((check) => {
        const missing = check.fields.find((p) => !isFilled(valueAt(data, p)))
        return missing
          ? { label: check.missing ?? check.label, ok: false, path: missing }
          : { label: check.label, ok: true }
      }),
    )
    setAddress(publicUrl(kit.domain, kit.url, kit.url ? getDataByPath(kit.url.slug) : undefined))
    setDiff(hasPublishedDoc ? { state: 'loading' } : { state: 'first' })
    setOpen(true)
    setMounted(true)
  }

  useEffect(() => {
    const el = dialog.current
    if (!open || !el || el.open) return
    el.showModal()
    // showModal zafokusuje prvý prvok (Zavrieť); hlavná akcia má fokus ako v návrhu (⌘↵).
    confirm.current?.focus()
  }, [open])

  // Súhrn zmien: aktuálny formulár oproti poslednej publikovanej verzii.
  useEffect(() => {
    if (!open || !hasPublishedDoc || !collectionSlug || id === undefined || id === null) return
    const controller = new AbortController()
    void Promise.all([
      latestVersion(routes.api, collectionSlug, id, true, controller.signal),
      latestVersion(routes.api, collectionSlug, id, false, controller.signal),
    ])
      .then(([published, latest]) => {
        if (!published?.version) return setDiff({ state: 'first' })
        const changed = changedFields(
          dataFields(fields, i18n),
          getData() as Record<string, unknown>,
          published.version,
        )
        const href =
          latest && latest.id !== published.id
            ? compareHref({
                adminRoute: routes.admin,
                collection: collectionSlug,
                id,
                to: latest.id,
                from: published.id,
              })
            : undefined
        setDiff({ state: 'ready', changed, ...(href ? { href } : {}) })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setDiff({ state: 'error' })
        return error
      })
    return () => controller.abort()
    // `fields` a `getData` sa menia s každým renderom formulára; stačí pri otvorení.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, hasPublishedDoc, collectionSlug, id, routes.api, routes.admin])

  const close = useCallback(() => {
    dialog.current?.close()
    setOpen(false)
  }, [])

  const publish = useCallback(() => {
    close()
    const button = wrap.current?.querySelector<HTMLButtonElement>('#action-save')
    if (!button || button.disabled) return
    confirmed.current = true
    try {
      button.click()
    } finally {
      confirmed.current = false
    }
  }, [close])

  const fix = (path: string) => {
    close()
    const found = findField(fields, path, i18n, blocksMap as unknown as KitBlocksMap)
    void revealField(path, found?.tabs ?? [])
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      publish()
    }
  }

  const { labels } = kit
  const subtitle = [title, address].filter(Boolean).join(' · ')

  return (
    <span ref={wrap} className="kit-publish-btn" onClickCapture={onClickCapture}>
      <PayloadPublishButton />
      {mounted && (
        <dialog
          ref={dialog}
          className="kit-publish"
          aria-labelledby={titleId}
          onClose={() => setOpen(false)}
          onKeyDown={onKeyDown}
          // Klik na pozadie (mimo karty) zavrie dialóg.
          onClick={(event) => {
            if (event.target === event.currentTarget) close()
          }}
        >
          <div className="kit-publish__card">
            <div className="kit-publish__head">
              <div className="kit-publish__titles">
                <h2 id={titleId} className="kit-publish__title">
                  {kit.title}
                </h2>
                {subtitle && <span className="kit-publish__subtitle">{subtitle}</span>}
              </div>
              <button
                type="button"
                className="kit-publish__close"
                aria-label={labels.close}
                onClick={close}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m4 4 8 8M12 4l-8 8" />
                </svg>
              </button>
            </div>

            <div className="kit-publish__body">
              {checks.length > 0 && (
                <section className="kit-publish__checks" aria-labelledby={`${titleId}-checks`}>
                  <h3 id={`${titleId}-checks`} className="kit-publish__eyebrow">
                    {labels.checks}
                  </h3>
                  <ul className="kit-publish__list">
                    {checks.map((check) => (
                      <li
                        key={check.label}
                        className={['kit-publish__check', !check.ok && 'kit-publish__check--warn']
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <CheckIcon ok={check.ok} />
                        <span className="kit-publish__check-label">{check.label}</span>
                        {check.path && (
                          <button
                            type="button"
                            className="kit-publish__fix"
                            onClick={() => fix(check.path as string)}
                          >
                            {labels.fix}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                  <span className="kit-publish__note">{labels.checksNote}</span>
                </section>
              )}

              {diff.state !== 'error' && (
                <div className="kit-publish__diff" aria-live="polite">
                  <KitIcon name="history" />
                  <span className="kit-publish__diff-text">
                    {diff.state === 'loading' && labels.loading}
                    {diff.state === 'first' && labels.firstPublish}
                    {diff.state === 'ready' && (
                      <>
                        {labels.compared}{' '}
                        <strong>
                          {diff.changed.length > 0
                            ? changedCount(diff.changed.length, labels)
                            : labels.noChanges}
                        </strong>
                        {diff.changed.length > 0 && ` (${diff.changed.join(', ')})`}
                      </>
                    )}
                  </span>
                  {diff.state === 'ready' && diff.href && (
                    <Link className="kit-publish__compare" href={diff.href} onClick={close}>
                      {labels.compare}
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="kit-publish__foot">
              <button type="button" className="kit-publish__cancel" onClick={close}>
                {labels.cancel}
              </button>
              <button
                type="button"
                className="kit-publish__confirm"
                aria-keyshortcuts="Meta+Enter Control+Enter"
                onClick={publish}
                ref={confirm}
              >
                {labels.confirm}
                <Kbd keys="mod+enter" aria-hidden="true" />
              </button>
            </div>
          </div>
        </dialog>
      )}
    </span>
  )
}
