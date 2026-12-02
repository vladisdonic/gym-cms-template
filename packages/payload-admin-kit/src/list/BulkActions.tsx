'use client'

import { useSelection } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { CellPopover, moveOptionFocus } from '../cells/edit/Popover'
import { Pill } from '../cells/Pill'
import { kitToast } from '../states/toast'
import { isPatchError, useDocApi, usePatch } from './mutation'
import type { PeekField } from './peekFields'
import type { AdminKitListLabels } from './types'

/** Najviac duplikátov naraz (každý je samostatná požiadavka). */
export const DUPLICATE_LIMIT = 25
const DUPLICATE_POOL = 4

export type BulkConfig = {
  /** Pole kategórie (select) pre „Zmeniť kategóriu“. */
  category?: Extract<PeekField, { kind: 'select' }>
  duplicate: boolean
}

/** Súhrn hromadnej akcie: „Zmenené: 4“, pri chybách aj „Nepodarilo sa: 1“. */
export const bulkSummary = (
  ok: number,
  failed: number,
  labels: Pick<AdminKitListLabels, 'bulkDone' | 'bulkFailed'>,
): string =>
  [
    ok > 0 ? labels.bulkDone.replace('{n}', String(ok)) : '',
    failed > 0 ? labels.bulkFailed.replace('{n}', String(failed)) : '',
  ]
    .filter(Boolean)
    .join(' · ')

/**
 * Hromadné akcie kitu nad výberom Payloadu: „Zmeniť kategóriu“ (cez endpoint
 * \`kit/patch\`, ktorý pri článkoch rozhoduje o koncepte podľa servera) a „Duplikovať“.
 * Ukážu sa, keď je niečo vybrané v tabuľke aj v galérii; vlastné akcie Payloadu (Upraviť,
 * Publikovať, Zmazať) ostávajú v jeho lište výberu.
 */
export function BulkActions({
  collection,
  config,
  labels,
}: {
  collection: string
  config: BulkConfig
  labels: AdminKitListLabels
}) {
  const { count, getSelectedIds, selectAll } = useSelection()
  // „Vybrať všetko (N)“ naprieč stranami: Payload vyberá dotazom, nie id → akcie kitu
  // (po id) by zmenili len časť. Zostávajú vypnuté s vysvetlením.
  const acrossPages = String(selectAll) === 'allAvailable'
  const docApi = useDocApi(collection)
  const patch = usePatch()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)

  if (count === 0 || (!config.category && !config.duplicate)) return null
  const category = config.category

  const changeCategory = async (value: string) => {
    if (!category) return
    setOpen(false)
    setBusy(true)
    const results = await patch(collection, getSelectedIds(), { [category.name]: value })
    setBusy(false)
    const failed = results.filter(isPatchError)
    const summary = bulkSummary(results.length - failed.length, failed.length, labels)
    if (failed.length > 0)
      kitToast.error(`${summary}${failed[0].error ? ` — ${failed[0].error}` : ''}`)
    else kitToast.success(summary)
    router.refresh()
  }

  const duplicate = async () => {
    const ids = getSelectedIds()
    if (ids.length > DUPLICATE_LIMIT) {
      kitToast.error(labels.bulkLimit.replace('{n}', String(DUPLICATE_LIMIT)))
      return
    }
    setBusy(true)
    // Každý duplikát je samostatná požiadavka a transakcia → po štyroch naraz.
    let ok = 0
    const queue = [...ids]
    await Promise.all(
      Array.from({ length: Math.min(DUPLICATE_POOL, queue.length) }, async () => {
        for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
          if ((await docApi.duplicate(id)).ok) ok++
        }
      }),
    )
    setBusy(false)
    const summary = bulkSummary(ok, ids.length - ok, labels)
    if (ok < ids.length) kitToast.error(summary)
    else kitToast.success(summary)
    router.refresh()
  }

  return (
    <div className="kit-bulk" role="group" aria-label={labels.bulkActions}>
      {category && (
        <button
          ref={anchor}
          type="button"
          className="kit-filter-add kit-bulk__action"
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={busy || acrossPages}
          title={acrossPages ? labels.bulkPageOnly : undefined}
          onClick={() => setOpen((o) => !o)}
        >
          {labels.bulkChange}
        </button>
      )}
      {config.duplicate && (
        <button
          type="button"
          className="kit-filter-add kit-bulk__action"
          disabled={busy || acrossPages}
          title={acrossPages ? labels.bulkPageOnly : undefined}
          onClick={() => void duplicate()}
        >
          {labels.duplicate}
        </button>
      )}
      {open && category && (
        <CellPopover anchor={anchor} label={category.label} onClose={() => setOpen(false)}>
          <div
            ref={list}
            role="listbox"
            aria-label={category.label}
            className="kit-options"
            onKeyDown={(event) => {
              if (moveOptionFocus(list.current, event.key)) event.preventDefault()
            }}
          >
            {category.options.map((option, index) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={false}
                tabIndex={index === 0 ? 0 : -1}
                className="kit-option"
                onClick={() => void changeCategory(option.value)}
              >
                <Pill color={option.color}>{option.label}</Pill>
              </button>
            ))}
          </div>
        </CellPopover>
      )}
    </div>
  )
}
