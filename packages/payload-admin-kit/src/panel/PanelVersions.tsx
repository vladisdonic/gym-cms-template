'use client'

import { Link, useConfig, useDocumentInfo, useTranslation } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import { useEffect, useState } from 'react'

import { authorId } from '../author/model'
import { useAuthorNames } from '../author/useAuthorNames'
import { compareHref } from '../publish/model'
import {
  classifyVersions,
  dayLabel,
  groupByDay,
  timeLabel,
  type VersionItem,
  type VersionRow,
} from '../versions/model'
import type { DocPanelKitProps } from './types'

/** Koľko posledných verzií panel ukáže; celý zoznam je vo `VersionsView`. */
export const PANEL_VERSIONS = 5

type State = { items: VersionItem[]; error: boolean } | null

/**
 * Záložka Verzie: posledné verzie po dňoch, riadok otvorí porovnanie
 * oproti verzii na webe, pod nimi odkaz na celý zoznam. Načíta sa pri otvorení záložky
 * a znova po každom uložení (autosave mení `updatedAt`).
 */
export function PanelVersions({
  kit,
}: {
  kit: Pick<DocPanelKitProps, 'labels' | 'timeZone' | 'versionLabels' | 'author'>
}) {
  const { id, collectionSlug, savedDocumentData } = useDocumentInfo()
  const {
    config: { routes, serverURL },
  } = useConfig()
  const { i18n } = useTranslation()
  const [state, setState] = useState<State>(null)
  const updatedAt = savedDocumentData?.updatedAt as string | undefined
  const withAuthor = Boolean(kit.author)
  const names = useAuthorNames(state?.items.map((item) => item.author) ?? [])

  useEffect(() => {
    if (!id || !collectionSlug) return
    const controller = new AbortController()
    const params = new URLSearchParams({
      'where[parent][equals]': String(id),
      sort: '-updatedAt',
      limit: String(PANEL_VERSIONS),
      depth: '0',
      'select[updatedAt]': 'true',
      'select[autosave]': 'true',
      'select[version][_status]': 'true',
    })
    if (withAuthor) params.set('select[version][updatedBy]', 'true')
    fetch(`${serverURL ?? ''}${routes.api}/${collectionSlug}/versions?${params}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { docs?: Record<string, unknown>[]; hasNextPage?: boolean }) => {
        const rows: VersionRow[] = (data.docs ?? []).map((doc) => {
          const version = (doc.version ?? {}) as { _status?: string; updatedBy?: unknown }
          const author = authorId(version.updatedBy)
          return {
            id: doc.id as string | number,
            updatedAt: String(doc.updatedAt),
            autosave: Boolean(doc.autosave),
            ...(version._status ? { status: version._status } : {}),
            ...(author !== null ? { author } : {}),
          }
        })
        setState({ items: classifyVersions(rows, !data.hasNextPage), error: false })
      })
      .catch((error: unknown) => {
        if ((error as Error)?.name !== 'AbortError') setState({ items: [], error: true })
      })
    return () => controller.abort()
  }, [id, collectionSlug, updatedAt, withAuthor, routes.api, serverURL])

  if (!id || !collectionSlug) return null
  const { labels, versionLabels, timeZone } = kit
  const language = i18n.language || 'sk'
  const adminRoute = routes.admin
  const all = formatAdminURL({
    adminRoute,
    path: `/collections/${collectionSlug}/${encodeURIComponent(String(id))}/versions`,
  })

  if (!state) return <div className="kit-panel-versions" aria-busy="true" />
  if (state.error) return <p className="kit-panel-versions__empty">{labels.versionsError}</p>

  const live = state.items.find((item) => item.live)
  const now = new Date()
  const groups = groupByDay(state.items, (item) =>
    dayLabel(item.updatedAt, now, versionLabels, timeZone, language),
  )

  return (
    <div className="kit-panel-versions">
      {state.items.length === 0 ? (
        <p className="kit-panel-versions__empty">{versionLabels.empty}</p>
      ) : (
        groups.map((group) => (
          <div key={group.day} role="group" aria-label={group.day}>
            <span className="kit-panel-versions__day" aria-hidden="true">
              {group.day}
            </span>
            <ul className="kit-panel-versions__items">
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link
                    className="kit-panel-versions__item"
                    href={compareHref({
                      adminRoute,
                      collection: collectionSlug,
                      id,
                      to: item.id,
                      ...(live && live.id !== item.id ? { from: live.id } : {}),
                    })}
                    data-kind={item.kind}
                    data-live={item.live || undefined}
                  >
                    <span className="kit-panel-versions__dot" aria-hidden="true" />
                    <span className="kit-panel-versions__label">{versionLabels[item.kind]}</span>
                    <span className="kit-panel-versions__meta">
                      {[
                        timeLabel(item.updatedAt, timeZone, language),
                        item.author !== undefined ? names[String(item.author)] : null,
                        item.live ? versionLabels.live : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
      <Link className="kit-panel-versions__all" href={all}>
        {labels.allVersions} →
      </Link>
    </div>
  )
}
