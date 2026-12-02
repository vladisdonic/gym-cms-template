'use client'

import { useDocumentInfo } from '@payloadcms/ui'

import { STATUS_TONE } from '../cells/status'
import { docStatus } from './meta'
import type { AdminKitEditLabels } from './types'

export type DocStatusKitProps = {
  labels: Pick<AdminKitEditLabels, 'draft' | 'published' | 'changed'>
}

/** Stav dokumentu ako štítok s bodkou (tóny ako v tabuľke, `.kit-status-pill` z list.css). */
export function StatusPill({ kit, className }: { kit: DocStatusKitProps; className?: string }) {
  const { docConfig, hasPublishedDoc, unpublishedVersionCount } = useDocumentInfo()
  const versions = docConfig && 'versions' in docConfig ? docConfig.versions : undefined
  const status = docStatus({
    drafts: Boolean(versions && typeof versions === 'object' && versions.drafts),
    hasPublishedDoc,
    unpublishedVersionCount,
  })
  if (!status) return null
  return (
    <span
      className={['kit-status-pill', `kit-status-pill--${STATUS_TONE[status]}`, className]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="kit-status-pill__dot" aria-hidden="true" />
      {kit.labels[status]}
    </span>
  )
}

/**
 * Stav v lište dokumentu (`admin.components.edit.Status`, návrh : štítok „Koncept“
 * vedľa názvu). Nahrádza text „Stav: …“ Payloadu; pridá ho plugin kolekciám s draftmi.
 */
export function DocStatus({ kit }: { kit: DocStatusKitProps }) {
  return <StatusPill kit={kit} className="kit-doc-status" />
}
