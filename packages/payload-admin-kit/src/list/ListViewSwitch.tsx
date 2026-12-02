'use client'

import { DefaultListView, useListDrawerContext } from '@payloadcms/ui'
import type { ListViewClientProps } from 'payload'
import { useState } from 'react'

import type { DocStatus, StatusLabels } from '../cells/types'
import { Gallery } from './Gallery'
import { ListToolbar } from './ListToolbar'
import { type PeekConfig, PeekProvider } from './Peek'
import { RowActionsLayer } from './RowActionsLayer'
import { ListRowsProvider } from './rows'
import type { FilterFieldDef } from './filters'
import type { SavedView } from './views'
import type { BulkConfig } from './BulkActions'
import type { ReorderConfig } from './useReorder'
import type { AdminKitListLabels, GalleryItem, ListView, StatusCounts } from './types'
import { useListView } from './useListView'

type Props = ListViewClientProps & {
  counts: StatusCounts
  dateField?: string
  /** Kolekcia má galériu (prepínač Galéria / Tabuľka); inak len tabuľka. */
  gallery: boolean
  items: GalleryItem[]
  labels: AdminKitListLabels
  pluralLabel: string
  /** Zobrazenie, s ktorým server stránku vykreslil (cookie, inak predvolené); karty a počty
   * načítal len v galérii. */
  serverView: ListView
  statusLabels: StatusLabels
  /** `useAsTitle` záznamov strany podľa id (potvrdenie zmazania). */
  titles: Record<string, string>
  /** Upraviteľný peek: polia a dotaz. */
  peek: PeekConfig
  /** Stav riadkov strany (zoznam Payloadu vie aj „zmeny v koncepte“). */
  statuses: Record<string, DocStatus>
  /** Polia „+ Filter“; prázdne = filtre Payloadu. */
  filterFields: FilterFieldDef[]
  timeZone?: string
  /** Predvolené záložky pohľadov. */
  views: SavedView[]
  bulk: BulkConfig
  /** Ručné poradie. */
  reorder?: ReorderConfig
}

/**
 * Zoznam kitu nad List view Payloadu: prepínač Galéria / Tabuľka (voľba v cookie, per
 * kolekcia, takže server v tabuľke nenačíta karty ani počty) a akcie riadku. V drawri výberu
 * (relationship) ostáva obyčajná tabuľka Payloadu.
 */
export function ListViewSwitch({
  counts,
  dateField,
  gallery,
  items,
  labels,
  pluralLabel,
  serverView,
  statusLabels,
  titles,
  peek,
  statuses,
  filterFields,
  timeZone,
  views,
  bulk,
  reorder,
  ...listProps
}: Props) {
  const { isInDrawer } = useListDrawerContext()
  const { view, shown, pending, setView } = useListView({
    slug: listProps.collectionSlug,
    serverView,
  })
  const [galleryRoot, setGalleryRoot] = useState<HTMLDivElement | null>(null)

  if (isInDrawer) return <DefaultListView {...listProps} />

  const showGallery = gallery && shown === 'gallery'
  const actions = {
    collection: listProps.collectionSlug,
    canCreate: Boolean(listProps.hasCreatePermission),
    canDelete: Boolean(listProps.hasDeletePermission),
    labels,
  }

  return (
    <div
      className="kit-list"
      tabIndex={-1}
      data-filters={filterFields.length > 0 ? 'kit' : undefined}
      data-view={showGallery ? 'gallery' : 'table'}
      aria-busy={pending || undefined}
    >
      <PeekProvider
        collection={listProps.collectionSlug}
        config={peek}
        labels={labels}
        statusLabels={statusLabels}
        statuses={statuses}
      >
        <DefaultListView
          {...listProps}
          BeforeListTable={
            <>
              {listProps.BeforeListTable}
              {(gallery || filterFields.length > 0) && (
                <ListToolbar
                  collection={listProps.collectionSlug}
                  views={views}
                  bulk={bulk}
                  counts={showGallery || views.length > 0 ? counts : null}
                  dateField={showGallery ? dateField : undefined}
                  filterFields={filterFields}
                  gallery={gallery}
                  labels={labels}
                  onViewChange={setView}
                  timeZone={timeZone}
                  view={view}
                />
              )}
            </>
          }
          Table={
            showGallery ? (
              <ListRowsProvider root={galleryRoot}>
                <div ref={setGalleryRoot}>
                  <Gallery
                    items={items}
                    labels={labels}
                    pluralLabel={pluralLabel}
                    statusLabels={statusLabels}
                    actions={actions}
                  />
                </div>
              </ListRowsProvider>
            ) : (
              <RowActionsLayer {...actions} titles={titles} reorder={reorder}>
                {listProps.Table}
              </RowActionsLayer>
            )
          }
        />
      </PeekProvider>
    </div>
  )
}
