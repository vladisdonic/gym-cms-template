'use client'

import { Link, useConfig, useListDrawerContext } from '@payloadcms/ui'
import type { CollectionSlug } from 'payload'
import { formatAdminURL } from 'payload/shared'
import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  collectionSlug: string
  linkURL?: string
  rowData: Record<string, unknown> & { id?: unknown }
  viewType?: string
}

/**
 * Odkaz na detail pre vlastnú bunku v prvom (prelinkovanom) stĺpci. Payload ho dáva len
 * svojej DefaultCell; v drawri výberu (relationship) namiesto odkazu vyberie riadok.
 */
export function CellLink({ children, collectionSlug, linkURL, rowData, viewType }: Props) {
  const { drawerSlug, onSelect } = useListDrawerContext()
  const {
    config: { routes },
  } = useConfig()
  const id = String(rowData.id ?? '')

  if (drawerSlug && typeof onSelect === 'function') {
    return (
      <button
        type="button"
        className="kit-cell-link"
        onClick={() =>
          onSelect({ collectionSlug: collectionSlug as CollectionSlug, doc: rowData, docID: id })
        }
      >
        {children}
      </button>
    )
  }

  const href =
    linkURL ??
    formatAdminURL({
      adminRoute: routes.admin,
      path: `/collections/${collectionSlug}${viewType === 'trash' ? '/trash' : ''}/${encodeURIComponent(id)}`,
    })
  return (
    <Link className="kit-cell-link" href={href} prefetch={false}>
      {children}
    </Link>
  )
}
