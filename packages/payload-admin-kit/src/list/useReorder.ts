'use client'

import { useListQuery } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { type KeyboardEvent, type PointerEvent, useState, useTransition } from 'react'

import { toDocId } from '../cells/values'
import { kitToast } from '../states/toast'
import { useDocApi } from './mutation'
import { dropIndex, moveId } from './reorder'
import { firstSort } from './views'
import type { AdminKitListLabels } from './types'

export type ReorderConfig = {
  /** Číselné pole poradia (\`workspace.reorder\`). */
  field: string
  /** \`defaultSort\` kolekcie (keď URL radenie neurčuje). */
  defaultSort?: string
}

type Box = { id: string; top: number; height: number }

/**
 * Ručné poradie pre vrstvu akcií riadku. Ťahať sa dá, len keď zoznam ukazuje celé
 * poradie: radenie podľa poľa poradia vzostupne, bez filtra a hľadania, všetky záznamy na
 * jednej strane. Ťahanie úchytom, šípky na úchyte a „Posunúť vyššie / nižšie“ v menu ukladajú
 * celé nové poradie cez \`POST /api/kit/reorder\`.
 */
export const useReorder = ({
  collection,
  config,
  boxes,
  wrap,
  labels,
}: {
  collection: string
  config?: ReorderConfig
  boxes: Box[]
  wrap: HTMLElement | null
  labels: AdminKitListLabels
}) => {
  const { query, data } = useListQuery()
  const docApi = useDocApi(collection)
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [saving, setSaving] = useState(false)
  const [drag, setDrag] = useState<{ id: string; from: number; to: number } | null>(null)

  const where = query?.where
  const enabled =
    Boolean(config) &&
    (firstSort(query?.sort) ?? config?.defaultSort) === config?.field &&
    (!where || Object.keys(where).length === 0) &&
    !query?.search &&
    Boolean(data) &&
    (data?.totalDocs ?? 0) <= (data?.docs?.length ?? 0) &&
    boxes.length > 1

  const ids = boxes.map((b) => b.id)

  const save = async (next: string[]) => {
    if (next.every((id, i) => id === ids[i])) return
    setSaving(true)
    try {
      const result = await docApi.reorder(next.map(toDocId))
      if (!result.ok) kitToast.error(result.error || labels.reorderError)
    } finally {
      setSaving(false)
      startTransition(() => router.refresh())
    }
  }

  const move = (id: string, delta: -1 | 1) => {
    if (saving || pending) return
    const from = ids.indexOf(id)
    const to = from + delta
    if (from < 0 || to < 0 || to >= ids.length) return
    void save(moveId(ids, from, to))
  }

  const yOf = (event: PointerEvent) => event.clientY - (wrap?.getBoundingClientRect().top ?? 0)

  const grip = (id: string) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || saving) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      const from = ids.indexOf(id)
      setDrag({ id, from, to: from })
    },
    onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
      if (!drag) return
      setDrag({ ...drag, to: dropIndex(boxes, yOf(event)) })
    },
    onPointerUp: () => {
      if (!drag) return
      const { from, to } = drag
      setDrag(null)
      void save(moveId(ids, from, to > from ? to - 1 : to))
    },
    onPointerCancel: () => setDrag(null),
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      // Esc počas ťahania ho zruší (pustenie myši potom nič neuloží).
      if (event.key === 'Escape' && drag) {
        event.preventDefault()
        event.stopPropagation()
        setDrag(null)
        return
      }
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
      event.preventDefault()
      move(id, event.key === 'ArrowUp' ? -1 : 1)
    },
  })

  /** Čiara, kam záznam padne (pozícia v px od vrchu vrstvy), počas ťahania. */
  const line =
    drag && drag.to !== drag.from && drag.to !== drag.from + 1
      ? drag.to < boxes.length
        ? boxes[drag.to].top
        : (boxes.at(-1)?.top ?? 0) + (boxes.at(-1)?.height ?? 0)
      : null

  return {
    enabled,
    busy: saving || pending,
    dragging: drag?.id ?? null,
    line,
    grip,
    moveUp: (id: string) => (ids.indexOf(id) > 0 ? () => move(id, -1) : undefined),
    moveDown: (id: string) =>
      ids.indexOf(id) >= 0 && ids.indexOf(id) < ids.length - 1 ? () => move(id, 1) : undefined,
  }
}
