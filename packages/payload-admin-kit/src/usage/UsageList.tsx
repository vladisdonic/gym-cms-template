'use client'

import { Link, useConfig } from '@payloadcms/ui'
import { useEffect, useId, useState } from 'react'

import { defaultUsageLabels } from './labels'
import type { UsageListKitProps, UsageResponse } from './types'

/** `off` = kolekcia nie je v `usage.collections` (endpoint vráti 404) → nič sa nevykreslí. */
type State = { key: string; data: UsageResponse | null; error: boolean; off?: boolean }

/**
 * „Použité na webe · N“: zoznam miest, kde sa záznam
 * používa — vľavo dokument, vpravo miesto („Úvodná fotka“, „Galéria“) alebo počet. Riadené
 * props (`collection`, `id`), aby ho mohol použiť aj detail mimo dokumentu (knižnica médií).
 * `refreshKey` (napr. čas uloženia) načíta zoznam znova; texty majú slovenské defaulty.
 *
 *   import { UsageList } from "@gym-cms/admin-kit/client"
 *   <UsageList collection="media" id={item.id} />
 */
export function UsageList({
  collection,
  id,
  refreshKey,
  kit,
}: {
  collection: string
  id: string | number
  refreshKey?: unknown
  kit?: UsageListKitProps
}) {
  const {
    config: { routes, serverURL },
  } = useConfig()
  const key = `${collection}:${String(id)}`
  const [loaded, setLoaded] = useState<State | null>(null)
  // Iný záznam (ďalšia fotka v knižnici) → kým sa nenačíta, nič staré sa neukáže.
  const state = loaded?.key === key ? loaded : null
  const headingId = useId()

  useEffect(() => {
    const controller = new AbortController()
    fetch(
      `${serverURL ?? ''}${routes.api}/kit-usage/${encodeURIComponent(collection)}/${encodeURIComponent(String(id))}`,
      { credentials: 'include', signal: controller.signal },
    )
      .then(async (res) => {
        if (res.status === 404) return setLoaded({ key, data: null, error: false, off: true })
        if (!res.ok) throw new Error(String(res.status))
        setLoaded({ key, data: (await res.json()) as UsageResponse, error: false })
      })
      .catch((error: unknown) => {
        if ((error as Error)?.name !== 'AbortError') setLoaded({ key, data: null, error: true })
      })
    return () => controller.abort()
  }, [collection, id, key, refreshKey, routes.api, serverURL])

  if (state?.off) return null
  const labels = { ...defaultUsageLabels, ...kit?.labels }
  const total = state?.data?.total

  return (
    <section className="kit-usage" aria-labelledby={headingId} aria-busy={!state}>
      <h3 id={headingId} className="kit-usage__title">
        {labels.title}
        {typeof total === 'number' && <span className="kit-usage__count"> · {total}</span>}
      </h3>
      {state?.error && <p className="kit-usage__empty">{labels.error}</p>}
      {state?.data && state.data.items.length === 0 && (
        <p className="kit-usage__empty">{labels.empty}</p>
      )}
      {state?.data && state.data.items.length > 0 && (
        <ul className="kit-usage__list">
          {state.data.items.map((item) => (
            <li key={item.href}>
              <Link className="kit-usage__item" href={item.href} data-kind={item.kind}>
                <span className="kit-usage__doc">{item.title}</span>
                <span className="kit-usage__where">
                  {item.kind === 'group' ? item.count : item.where.join(', ')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
