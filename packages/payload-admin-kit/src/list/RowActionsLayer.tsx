'use client'

import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'

import { defaultListLabels } from './labels'
import { GripIcon, PeekIcon } from './icons'
import { usePeek } from './Peek'
import { type ReorderConfig, useReorder } from './useReorder'
import { RowMenu } from './RowMenu'
import { ListRowsProvider, useListRows } from './rows'
import type { AdminKitListLabels } from './types'

type Props = {
  children: ReactNode
  collection: string
  canCreate?: boolean
  canDelete?: boolean
  labels?: Partial<AdminKitListLabels>
  /** Názvy záznamov (`useAsTitle`) podľa id pre potvrdenie zmazania. */
  titles?: Record<string, string>
  /** Upraviteľný peek: tlačidlo „Náhľad“ pri riadku a položka v menu. */
  onPeek?: (id: string, returnFocus: HTMLElement | null) => void
  /** Ručné poradie ťahaním. */
  reorder?: ReorderConfig
}

type RowBox = { id: string; top: number; height: number }

const sameBoxes = (a: RowBox[], b: RowBox[]) =>
  a.length === b.length &&
  a.every((r, i) => r.id === b[i].id && r.top === b[i].top && r.height === b[i].height)

/**
 * Názov riadku do potvrdenia, keď ho server nedal (`titles`): prvé tri neprázdne bunky, napr.
 * „Pondelok · 07:00 · Ranný Mix“ v Rozvrhu (samotný deň záznam neurčí).
 */
export const rowTitle = (row: HTMLElement | null, fallback: string): string => {
  if (!row) return fallback
  const texts = [...row.querySelectorAll('td:not(.cell-_select)')]
    .map((cell) => cell.textContent?.trim() ?? '')
    .filter(Boolean)
    .slice(0, 3)
  return texts.length > 0 ? texts.join(' · ') : fallback
}

/**
 * Akcie riadku tabuľky Payloadu: vrstva vedľa tabuľky, nie stĺpec — nový stĺpec by
 * používatelia s uloženými stĺpcami nevideli a Payload kľúčuje bunky podľa poradia. Pri
 * každom riadku je „⋯“ pripnuté k pravému okraju (tabuľka sa pod ním posúva); na počítači sa
 * ukáže pri prejdení myšou alebo fokuse, na dotykovom zariadení stále. Id záznamu sa číta
 * z `data-id` riadku až pri kliknutí.
 */
export function RowActionsLayer({ children, labels, onPeek, ...rest }: Props) {
  // Prvok v stave, nie v refe: layout efekt dieťaťa (`Actions`) beží skôr, ako React
  // priradí ref rodičovského `div`.
  const [wrap, setWrap] = useState<HTMLDivElement | null>(null)
  // V zozname kitu s `workspace.peek` otvára „Náhľad“ peek zoznamu.
  const peek = usePeek()
  const openPeek =
    onPeek ??
    (peek?.editable
      ? (id: string, returnFocus: HTMLElement | null) => peek.open({ id, returnFocus })
      : undefined)
  return (
    <ListRowsProvider root={wrap}>
      <div
        ref={setWrap}
        className={[
          'kit-rows',
          openPeek ? 'kit-rows--peek' : '',
          rest.reorder ? 'kit-rows--reorder' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
        <Actions
          wrap={wrap}
          labels={{ ...defaultListLabels, ...labels }}
          onPeek={openPeek}
          {...rest}
        />
      </div>
    </ListRowsProvider>
  )
}

function Actions({
  wrap,
  collection,
  canCreate = false,
  canDelete = false,
  labels,
  titles,
  onPeek,
  reorder,
}: Omit<Props, 'children' | 'labels'> & {
  wrap: HTMLDivElement | null
  labels: AdminKitListLabels
}) {
  const rows = useListRows()
  const [boxes, setBoxes] = useState<RowBox[]>([])
  const boxesRef = useRef(boxes)

  useLayoutEffect(() => {
    if (!wrap) return
    const measure = () => {
      const base = wrap.getBoundingClientRect()
      const next = [...wrap.querySelectorAll<HTMLElement>('tr[data-id]')].map((tr) => {
        const rect = tr.getBoundingClientRect()
        return {
          id: tr.dataset.id ?? '',
          top: Math.round(rect.top - base.top),
          height: Math.round(rect.height),
        }
      })
      if (!sameBoxes(next, boxesRef.current)) {
        boxesRef.current = next
        setBoxes(next)
      }
    }
    measure()
    // Zmeny v tabuľke (nové riadky, editor v bunke) sa zlúčia do jedného merania na snímku;
    // výšky riadkov po zmene textu zachytí ResizeObserver na obale.
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    const table = wrap.querySelector('.table') ?? wrap
    const mutations = new MutationObserver(schedule)
    mutations.observe(table, { childList: true, subtree: true })
    const sizes = new ResizeObserver(schedule)
    sizes.observe(wrap)
    return () => {
      cancelAnimationFrame(frame)
      mutations.disconnect()
      sizes.disconnect()
    }
  }, [wrap])

  const rowOf = (id: string) => rows?.element(id) ?? null
  const order = useReorder({ collection, config: reorder, boxes, wrap, labels })

  return (
    <>
      {order.line !== null && (
        <div className="kit-rows__drop" style={{ top: order.line }} aria-hidden="true" />
      )}
      <div className="kit-rows__actions" data-reorder={order.enabled || undefined}>
        {boxes.map((box) => (
          <div
            key={box.id}
            data-id={box.id}
            className="kit-row-actions"
            data-active={rows?.active === box.id || order.dragging === box.id || undefined}
            style={{ top: box.top, height: box.height }}
          >
            {order.enabled && (
              <button
                type="button"
                className="kit-row-menu kit-row-grip"
                aria-label={`${labels.dragHandle}: ${titles?.[box.id] ?? box.id}`}
                aria-busy={order.busy || undefined}
                {...order.grip(box.id)}
              >
                <GripIcon />
              </button>
            )}
            {onPeek && (
              <button
                type="button"
                className="kit-row-menu kit-row-peek"
                aria-label={`${labels.peekAction}: ${titles?.[box.id] ?? box.id}`}
                onClick={(event) => onPeek(box.id, event.currentTarget)}
              >
                <PeekIcon />
              </button>
            )}
            <RowMenu
              onPeek={
                onPeek ? (id) => onPeek(id, rowOf(id)?.querySelector('a') ?? null) : undefined
              }
              collection={collection}
              id={() => rowOf(box.id)?.dataset.id ?? null}
              title={() => titles?.[box.id] ?? rowTitle(rowOf(box.id), box.id)}
              labels={labels}
              canCreate={canCreate}
              canDelete={canDelete}
              onMoveUp={order.enabled ? order.moveUp(box.id) : undefined}
              onMoveDown={order.enabled ? order.moveDown(box.id) : undefined}
            />
          </div>
        ))}
      </div>
    </>
  )
}
