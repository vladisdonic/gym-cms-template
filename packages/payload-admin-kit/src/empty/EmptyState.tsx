'use client'

import { Link, useListDrawerContext, useListQuery } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

import { COMMAND_OPEN_EVENT } from '../nav/SearchButton'
import { KitIcon } from '../shared/icons'
import { useQuickShortcuts } from '../shortcuts/client'
import { Kbd } from '../shortcuts/Kbd'
import { emptyKind, hasConditions } from './model'
import type { EmptyStateKitProps } from './types'

type Props = {
  kit: EmptyStateKitProps
  hasCreatePermission?: boolean
  newDocumentURL?: string
}

/**
 * Prázdny stav zoznamu v slote `afterListTable`, hneď za
 * prázdnym stavom Payloadu (`.no-results`), ktorý `empty.css` vtedy skryje:
 * - prázdna kolekcia: ilustrácia, nadpis kolekcie, „Nový …“ a pri rýchlych skratkách `N`,
 * - žiadne výsledky: „Nič sme nenašli pre …“, zrušiť filter/hľadanie, hľadať všade (⌘K).
 * V zásuvke výberu a v koši nič — tam ostáva Payload.
 */
export function EmptyState({ kit, hasCreatePermission, newDocumentURL }: Props) {
  const { data, query, refineListData } = useListQuery()
  const { isInDrawer } = useListDrawerContext()
  const pathname = usePathname()
  const quick = useQuickShortcuts()

  const search = typeof query?.search === 'string' ? query.search.trim() : ''
  const kind = emptyKind({
    totalDocs: data?.totalDocs,
    docs: data?.docs?.length,
    search,
    where: query?.where,
  })
  if (!kind || isInDrawer || pathname?.endsWith('/trash')) return null

  const { labels, collection } = kit
  if (kind === 'noResults') {
    const filtered = hasConditions(query?.where)
    return (
      <div className="kit-empty kit-empty--results">
        <p className="kit-empty__title">
          {search ? labels.noResultsQuery.replace('{query}', search) : labels.noResultsFilter}
        </p>
        <p className="kit-empty__text">
          {search ? labels.noResultsText : labels.noResultsFilterText}
        </p>
        <div className="kit-empty__actions">
          <button
            type="button"
            className="kit-empty__button"
            // Hľadanie aj filter naraz (jedna zmena URL Payloadu)
            onClick={() => void refineListData({ search: '', where: {}, page: 1 })}
          >
            {filtered ? labels.clearFilter : labels.clearSearch}
          </button>
          {search && (
            <button
              type="button"
              className="kit-empty__button"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent(COMMAND_OPEN_EVENT, { detail: { query: search } }),
                )
              }
            >
              {labels.searchEverywhere}
            </button>
          )}
        </div>
      </div>
    )
  }

  const canCreate = Boolean(hasCreatePermission && newDocumentURL)
  return (
    <div className="kit-empty">
      <span className="kit-empty__art" aria-hidden="true">
        <span className="kit-empty__card kit-empty__card--back" />
        <span className="kit-empty__card kit-empty__card--front">
          <span />
          <span />
          <span />
        </span>
      </span>
      <p className="kit-empty__title">{collection.title ?? labels.emptyTitle}</p>
      {collection.text && <p className="kit-empty__text">{collection.text}</p>}
      {canCreate && (
        <div className="kit-empty__actions">
          <Link className="kit-empty__button kit-empty__button--primary" href={newDocumentURL!}>
            <KitIcon name="plus" />
            {collection.create ?? labels.create}
          </Link>
          {quick && (
            <span className="kit-empty__hint">
              {labels.shortcutHint} <Kbd keys="n" />
            </span>
          )}
        </div>
      )}
    </div>
  )
}
