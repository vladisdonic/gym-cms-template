'use client'

import type { ToggleCellLabels } from '../types'
import { type CellEditTarget, useCellEdit } from './useCellEdit'

type Props = CellEditTarget & {
  /** Po úspešnom uložení (peek si dokument načíta znova). */
  onSaved?: () => void
  value: boolean
  /** Názov poľa pre čítačky („Zobraziť na webe“). */
  label: string
  labels: ToggleCellLabels
}

/**
 * Prepínač v bunke: klik, Space alebo Enter uloží hneď. Bez oprávnenia alebo v drawri
 * výberu je to len zobrazenie ako `ToggleCell`.
 */
export function ToggleEditor({ value, label, labels, onSaved, ...target }: Props) {
  const edit = useCellEdit(target, value, { onSaved })
  const on = edit.value
  const className = on ? 'kit-toggle kit-toggle--on' : 'kit-toggle'

  if (!edit.editable) {
    return <span className={className} role="img" aria-label={on ? labels.on : labels.off} />
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-busy={edit.saving || undefined}
      className={`${className} kit-toggle--button`}
      onClick={(event) => {
        event.stopPropagation()
        void edit.save(!on)
      }}
    />
  )
}
