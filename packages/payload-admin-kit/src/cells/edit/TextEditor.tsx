'use client'

import { useId, useState } from 'react'

import { type CellEditTarget, useCellEdit } from './useCellEdit'

type Props = CellEditTarget & {
  value: string | number | null
  label: string
  required?: boolean
  /** Číslo (`number`) namiesto textu. */
  number?: boolean
  onSaved?: () => void
}

/**
 * Text alebo číslo v peeku. Uloží len Enter: odchod z poľa, Esc ani zatvorenie peeku
 * neukladajú, aby sa na web nedostal napoly napísaný text (čisto publikovaný článok ide pri
 * uložení rovno na web). Esc rozpísanú zmenu zahodí.
 */
export function TextEditor({ value, label, required, number, onSaved, ...target }: Props) {
  const edit = useCellEdit(target, value, { onSaved })
  const [draft, setDraft] = useState<string | null>(null)
  const hintId = useId()
  const text = edit.value === null || edit.value === undefined ? '' : String(edit.value)

  if (!edit.editable) return text ? <span>{text}</span> : null

  const parse = (raw: string): string | number | null | undefined => {
    const trimmed = raw.trim()
    if (trimmed === '') return required ? undefined : null
    if (!number) return trimmed
    const parsed = Number(trimmed.replace(',', '.'))
    return Number.isFinite(parsed) ? parsed : undefined
  }

  return (
    <span className="kit-text-edit">
      <input
        className="kit-text-edit__input"
        type="text"
        inputMode={number ? 'decimal' : undefined}
        aria-label={label}
        placeholder="—"
        aria-describedby={hintId}
        aria-busy={edit.saving || undefined}
        aria-invalid={draft !== null && parse(draft) === undefined ? true : undefined}
        value={draft ?? text}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && draft !== null) {
            // Zahodiť zmenu, peek ostane otvorený.
            event.preventDefault()
            event.stopPropagation()
            setDraft(null)
          }
          if (event.key !== 'Enter' || draft === null) return
          event.preventDefault()
          const next = parse(draft)
          if (next === undefined) return
          setDraft(null)
          if (next !== edit.value) void edit.save(next)
        }}
      />
      <span id={hintId} className="kit-text-edit__hint" hidden={draft === null}>
        {edit.labels.enterToSave}
      </span>
    </span>
  )
}
