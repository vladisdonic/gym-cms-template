'use client'

import { useListQuery } from '@payloadcms/ui'

import { Segment } from '../shared/Segment'
import { type BulkConfig, BulkActions } from './BulkActions'
import { FilterBar } from './FilterBar'
import { SaveView, useSavedViews, ViewTabs } from './ViewTabs'
import { activeView, canSaveView, firstSort, type SavedView } from './views'
import {
  type FilterFieldDef,
  type StatusFilter,
  statusOfChips,
  whereToChips,
  withStatusChip,
} from './filters'
import { GalleryIcon, SortIcon, TableIcon } from './icons'
import { isAscending, toggledSort } from './model'
import type { AdminKitListLabels, ListView, StatusCounts } from './types'

type Props = {
  collection: string
  /** Predvolené záložky pohľadov; s nimi záložky nahradia čipy stavu. */
  views: SavedView[]
  /** Hromadné akcie kitu. */
  bulk: BulkConfig
  /** Počty pre filtre stavu (len galéria kolekcie s draftmi). */
  counts: StatusCounts
  /** Pole dátumu pre radenie „Najnovšie“ (len galéria). */
  dateField?: string
  /** Polia „+ Filter“ (pracovná plocha). */
  filterFields: FilterFieldDef[]
  /** Kolekcia má galériu → prepínač Galéria / Tabuľka. */
  gallery: boolean
  labels: AdminKitListLabels
  onViewChange: (view: ListView) => void
  timeZone?: string
  view: ListView
}

/**
 * Riadok nad zoznamom: prepínač Galéria / Tabuľka
 * (radiogroup, šípky), v galérii filtre stavu a radenie podľa dátumu, „+ Filter“ s čipmi.
 * Stĺpce Payloadu stoja v tom istom riadku (list.css).
 */
export function ListToolbar({
  collection,
  views,
  bulk,
  counts,
  dateField,
  filterFields,
  gallery,
  labels,
  onViewChange,
  timeZone,
  view,
}: Props) {
  const { handleSortChange, handleWhereChange, query } = useListQuery()
  const ctx = { timeZone, now: new Date() }
  // Dotaz sa rozloží na čipy raz pre celý riadok (stav, filtre, záložky).
  const parsed = { ...whereToChips(query?.where, filterFields, ctx), sort: firstSort(query?.sort) }
  const { chips, custom } = parsed
  const status: StatusFilter | null = custom ? null : statusOfChips(chips)
  const saved = useSavedViews(collection, views, labels)
  const activeTab = activeView(saved.views, parsed)
  const filters: Array<{ key: StatusFilter; label: string; count?: number }> =
    counts && views.length === 0
      ? [
          { key: 'all', label: labels.all, count: counts.all },
          { key: 'published', label: labels.published, count: counts.published },
          { key: 'draft', label: labels.drafts, count: counts.draft },
        ]
      : []
  const ascending = dateField ? isAscending(query?.sort, dateField) : false

  return (
    <div className="kit-list-toolbar">
      {gallery && (
        <Segment<ListView>
          label={labels.view}
          value={view}
          onChange={onViewChange}
          options={[
            {
              value: 'gallery',
              label: (
                <>
                  <GalleryIcon />
                  <span className="kit-list-toolbar__label">{labels.gallery}</span>
                </>
              ),
            },
            {
              value: 'table',
              label: (
                <>
                  <TableIcon />
                  <span className="kit-list-toolbar__label">{labels.table}</span>
                </>
              ),
            },
          ]}
        />
      )}

      <ViewTabs
        saved={saved}
        active={activeTab}
        labels={labels}
        counts={counts}
        timeZone={timeZone}
        onViewChange={gallery ? onViewChange : undefined}
      />

      {filters.length > 0 && (
        <>
          {gallery && <span className="kit-list-toolbar__sep" aria-hidden="true" />}
          <div className="kit-chips" role="group" aria-label={labels.statusFilter}>
            {filters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                className="kit-chip"
                aria-pressed={status === filter.key}
                onClick={() =>
                  void handleWhereChange?.(
                    withStatusChip(query?.where, filter.key, filterFields, ctx),
                  )
                }
              >
                {filter.label}
                {filter.count === undefined ? '' : ` · ${filter.count}`}
              </button>
            ))}
          </div>
        </>
      )}

      {filterFields.length > 0 && (
        <FilterBar
          chips={chips}
          custom={custom}
          fields={filterFields}
          labels={labels}
          timeZone={timeZone}
        />
      )}

      {canSaveView(activeTab, parsed) && <SaveView saved={saved} query={parsed} labels={labels} />}

      <BulkActions collection={collection} config={bulk} labels={labels} />

      {dateField && (
        <button
          type="button"
          className="kit-list-toolbar__sort cms-hov"
          onClick={() => void handleSortChange?.(toggledSort(query?.sort, dateField))}
        >
          <SortIcon />
          <span className="kit-list-toolbar__label">
            {ascending ? labels.oldest : labels.newest}
          </span>
        </button>
      )}
    </div>
  )
}
