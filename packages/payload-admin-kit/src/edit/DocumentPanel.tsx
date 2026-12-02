'use client'

import { useDocumentInfo, useTranslation } from '@payloadcms/ui'

import { authorId, UPDATED_BY } from '../author/model'
import { useAuthorNames } from '../author/useAuthorNames'
import { StatusPill } from './DocStatus'
import { formatDocDate } from './meta'
import type { AdminKitEditLabels } from './types'

export type DocumentPanelKitProps = {
  labels: AdminKitEditLabels
}

/**
 * Hlavička bočného panela: riadky „popis / hodnota“ —
 * stav (pri draftoch), vytvorené, upravené a kto upravil (pole `updatedBy`). Pole `type: 'ui'` s `admin.position: 'sidebar'`,
 * ktoré pridá plugin (`edit.panel`); pri novom zázname sa nezobrazí.
 */
export function DocumentPanel({ kit }: { kit: DocumentPanelKitProps }) {
  const { id, savedDocumentData } = useDocumentInfo()
  const { i18n } = useTranslation()
  const author = authorId(savedDocumentData?.[UPDATED_BY])
  const authorName = useAuthorNames([author])[String(author)]
  if (!id) return null

  const { labels } = kit
  const locale = i18n.language || 'sk'
  const created = formatDocDate(savedDocumentData?.createdAt, { locale })
  const updated = formatDocDate(savedDocumentData?.updatedAt, { locale, time: true })

  return (
    <dl className="kit-doc-panel">
      <div className="kit-doc-panel__status">
        <dt>{labels.status}</dt>
        <dd>
          <StatusPill kit={{ labels }} />
        </dd>
      </div>
      {created && (
        <div>
          <dt>{labels.created}</dt>
          <dd>{created}</dd>
        </div>
      )}
      {updated && (
        <div>
          <dt>{labels.updated}</dt>
          <dd>{updated}</dd>
        </div>
      )}
      {authorName && (
        <div data-row="updated-by">
          <dt>{labels.updatedBy}</dt>
          <dd>{authorName}</dd>
        </div>
      )}
    </dl>
  )
}
