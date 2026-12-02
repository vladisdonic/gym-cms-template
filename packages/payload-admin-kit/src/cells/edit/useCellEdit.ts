'use client'

import { useAuth, useListDrawerContext } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useCallback, useRef, useState, useTransition } from 'react'

import { isPatchError, usePatch } from '../../list/mutation'
import { kitToast } from '../../states/toast'
import type { DocStatus } from '../types'
import { useEditLabels } from './context'
import { announceDraft, type CollectionPermissions, canUpdateField } from './model'

export type CellEditTarget = {
  collection: string
  id?: number | string
  /** Pole najvyššej úrovne, ktoré bunka mení. */
  field: string
  /** Stav riadku pri vykreslení (len na rozhodnutie o hláške, nie o publikovaní). */
  status?: DocStatus
  /** Kôš a pod.: bunka len zobrazuje. */
  disabled?: boolean
}

/**
 * Hodnota bunky s optimistickou úpravou. Lokálna hodnota platí, kým sa zoznam po uložení
 * znova nenačíta zo servera (potom platí server, aj keď zmenu napr. hook vrátil); pri chybe sa
 * vráti predošlá a ukáže sa `kitToast` (akciu „Späť“ môže doplniť volajúci cez `onSaved`). Kým beží uloženie, ďalšie sa ignoruje. V drawri výberu a bez oprávnenia
 * `editable` = false.
 */
export const useCellEdit = <T>(
  { collection, id, field, status, disabled }: CellEditTarget,
  value: T,
  { onSaved }: { onSaved?: (prev: T, next: T) => void } = {},
) => {
  const { isInDrawer } = useListDrawerContext()
  const { permissions } = useAuth()
  const labels = useEditLabels()
  const patch = usePatch()
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()

  const [local, setLocal] = useState<{ value: T } | null>(null)
  const [saving, setSaving] = useState(false)
  const inFlight = useRef(false)

  // Úpravy stavu počas vykreslenia (nie v efekte): nové dáta zo servera, iný riadok alebo
  // dokončené obnovenie zoznamu → lokálna hodnota padá.
  const [seen, setSeen] = useState({ id, value, refreshing })
  if (!Object.is(seen.value, value) || seen.id !== id || seen.refreshing !== refreshing) {
    setSeen({ id, value, refreshing })
    if (!Object.is(seen.value, value) || seen.id !== id || !refreshing) setLocal(null)
  }

  const collections = permissions?.collections as Record<string, CollectionPermissions> | undefined
  const editable =
    !disabled && !isInDrawer && id !== undefined && canUpdateField(collections?.[collection], field)

  const current = local ? local.value : value

  const save = useCallback(
    async (next: T, data: Record<string, unknown> = { [field]: next }): Promise<boolean> => {
      if (id === undefined || inFlight.current) return false
      inFlight.current = true
      const previous = local
      const prev = previous ? previous.value : value
      setLocal({ value: next })
      setSaving(true)
      const [result] = await patch(collection, [id], data)
      inFlight.current = false
      setSaving(false)
      if (isPatchError(result)) {
        setLocal(previous)
        kitToast.error(result?.error || labels.saveError)
        return false
      }
      if (announceDraft(result.mode, status)) kitToast.info(labels.savedDraft)
      onSaved?.(prev, next)
      startRefresh(() => router.refresh())
      return true
    },
    [collection, field, id, labels, local, onSaved, patch, router, status, value],
  )

  return { value: current, editable, saving, save, labels }
}
