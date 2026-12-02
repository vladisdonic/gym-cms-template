'use client'

import { Link, useConfig, useDocumentInfo } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'

import { useInDrawer } from '../shared/hooks'
import { KitIcon } from '../shared/icons'
import type { AdminKitEditLabels } from './types'

export type DocVersionsKitProps = {
  labels: Pick<AdminKitEditLabels, 'versions'>
}

/**
 * Ikona „História verzií“ v lište dokumentu. V dokumente nahrádza záložky
 * Upraviť / Verzie / API Payloadu (CSS ich skryje); vedie na zoznam verzií záznamu.
 */
export function DocVersions({ kit }: { kit: DocVersionsKitProps }) {
  const { id, collectionSlug, docConfig } = useDocumentInfo()
  const {
    config: { routes },
  } = useConfig()
  const inDrawer = useInDrawer()
  const versions = docConfig && 'versions' in docConfig ? docConfig.versions : undefined
  if (!id || !collectionSlug || !versions || inDrawer) return null

  const href = formatAdminURL({
    adminRoute: routes.admin,
    path: `/collections/${collectionSlug}/${encodeURIComponent(String(id))}/versions`,
  })
  return (
    <Link
      className="kit-doc-icon"
      href={href}
      aria-label={kit.labels.versions}
      title={kit.labels.versions}
    >
      <KitIcon name="history" />
    </Link>
  )
}
