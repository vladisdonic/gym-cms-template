import { Link, SetDocumentStepNav } from '@payloadcms/ui'
import type { CollectionSlug, DocumentViewServerProps } from 'payload'
import { notFound } from 'next/navigation'
import React from 'react'

import { authorId, hasAuthor } from '../author/model'
import { authorNames } from '../author/plugin'
import { compareHref } from '../publish/model'
import { classifyVersions, dayLabel, groupByDay, timeLabel, type VersionItem } from './model'
import type { VersionsKitProps } from './types'

type Props = DocumentViewServerProps & { kit: VersionsKitProps }

/** Koľko verzií sa načíta naraz (Payload ich podľa `maxPerDoc` aj tak maže). */
const LIMIT = 100

/**
 * Zoznam verzií dokumentu: skupiny po dňoch, druh
 * verzie, čas, aktuálny koncept (A) a verzia na webe (B). Riadok otvorí porovnanie Payloadu
 * (`/versions/:id`) oproti verzii na webe; obnovenie verzie je tam.
 */
export async function VersionsView({ initPageResult, kit }: Props) {
  const { collectionConfig, docID, req } = initPageResult
  if (!collectionConfig || docID === undefined || docID === null) return notFound()
  const { labels, timeZone } = kit
  const language = req.i18n?.language ?? 'sk'
  const adminRoute = req.payload.config.routes.admin

  const withAuthor = hasAuthor(collectionConfig.fields)
  const result = await req.payload.findVersions({
    collection: collectionConfig.slug as CollectionSlug,
    where: { parent: { equals: docID } },
    sort: '-updatedAt',
    limit: LIMIT,
    depth: 0,
    overrideAccess: false,
    user: req.user,
    select: {
      updatedAt: true,
      autosave: true,
      version: { _status: true, ...(withAuthor ? { updatedBy: true } : {}) },
    },
  })

  const rows = result.docs.map((doc) => {
    const version = (doc.version ?? {}) as { _status?: string; updatedBy?: unknown }
    const author = authorId(version.updatedBy)
    return {
      id: doc.id,
      updatedAt: String(doc.updatedAt),
      autosave: Boolean((doc as { autosave?: boolean }).autosave),
      ...(version._status ? { status: version._status } : {}),
      ...(author !== null ? { author } : {}),
    }
  })
  const names = await authorNames(req, [
    ...new Set(rows.flatMap((row) => (row.author !== undefined ? [row.author] : []))),
  ])
  const items = classifyVersions(rows, !result.hasNextPage)
  const live = items.find((item) => item.live)
  const current = items.find((item) => item.mark === 'A')
  const now = new Date()
  const groups = groupByDay(items, (item) =>
    dayLabel(item.updatedAt, now, labels, timeZone, language),
  )

  const maxPerDoc =
    typeof collectionConfig.versions === 'object' ? collectionConfig.versions.maxPerDoc : undefined

  const hrefOf = (item: VersionItem) =>
    compareHref({
      adminRoute,
      collection: collectionConfig.slug,
      id: docID,
      to: item.id,
      ...(live && live.id !== item.id ? { from: live.id } : {}),
    })

  const meta = (item: VersionItem) =>
    [
      timeLabel(item.updatedAt, timeZone, language),
      item.author !== undefined ? names[String(item.author)] : null,
      item.live ? labels.live : null,
    ]
      .filter(Boolean)
      .join(' · ')

  return (
    <main className="kit-versions">
      <SetDocumentStepNav
        collectionSlug={collectionConfig.slug}
        id={docID}
        pluralLabel={collectionConfig.labels?.plural}
        useAsTitle={collectionConfig.admin?.useAsTitle}
        view={labels.title}
      />
      <section className="kit-versions__card" aria-labelledby="kit-versions-title">
        <div className="kit-versions__head">
          <h2 id="kit-versions-title" className="kit-versions__title">
            {labels.title}
          </h2>
          {maxPerDoc ? (
            <span className="kit-versions__sub">
              {labels.kept.replace('{count}', String(maxPerDoc))}
            </span>
          ) : null}
        </div>

        {items.length === 0 ? (
          <p className="kit-versions__empty">{labels.empty}</p>
        ) : (
          <div className="kit-versions__list">
            {groups.map((group) => (
              <div
                key={group.day}
                className="kit-versions__group"
                role="group"
                aria-label={group.day}
              >
                <span className="kit-versions__day" aria-hidden="true">
                  {group.day}
                </span>
                <ul className="kit-versions__items">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <Link
                        className="kit-versions__item"
                        href={hrefOf(item)}
                        data-kind={item.kind}
                        data-live={item.live || undefined}
                        data-mark={item.mark}
                      >
                        <span className="kit-versions__dot" aria-hidden="true" />
                        <span className="kit-versions__text">
                          <span className="kit-versions__label">{labels[item.kind]}</span>
                          <span className="kit-versions__meta">{meta(item)}</span>
                        </span>
                        {item.mark && (
                          <span className="kit-versions__mark" aria-hidden="true">
                            {item.mark}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {current && live && (
          <div className="kit-versions__foot">
            <Link className="kit-versions__compare" href={hrefOf(current)}>
              {labels.compare}
            </Link>
            <span className="kit-versions__note">{labels.restoreNote}</span>
          </div>
        )}
      </section>
    </main>
  )
}
