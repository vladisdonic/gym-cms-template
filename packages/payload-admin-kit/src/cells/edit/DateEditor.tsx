'use client'

import { useRef, useState } from 'react'

import { dayOf, dayToISO, formatDay } from './model'
import { CellPopover } from './Popover'
import { type CellEditTarget, useCellEdit } from './useCellEdit'

type Props = CellEditTarget & {
  /** Po úspešnom uložení (peek si dokument načíta znova). */
  onSaved?: () => void
  value: string | null
  label: string
  required?: boolean
  timeZone?: string
}

/**
 * Dátum v bunke s natívnym výberom dňa. Zapíše 12:00 UTC zvoleného dňa ako formulár
 * Payloadu pri `dayOnly`, takže deň sa nemení podľa letného času ani pásma prehliadača.
 */
export function DateEditor({ value, label, required, timeZone, onSaved, ...target }: Props) {
  const edit = useCellEdit(target, value, { onSaved })
  const [open, setOpen] = useState(false)
  // Rozpísaný deň: písanie roka by po každej číslici menilo hodnotu, ukladá sa až Enter
  // alebo zatvorenie panela; Esc zmenu zahodí.
  const [draft, setDraft] = useState<string | null>(null)
  const anchor = useRef<HTMLButtonElement>(null)
  const text = formatDay(edit.value, timeZone)

  if (!edit.editable) return text ? <span className="kit-date">{text}</span> : null

  const commit = (next: string | null | undefined, focus = true) => {
    setOpen(false)
    setDraft(null)
    if (focus) anchor.current?.focus()
    if (next !== undefined && next !== edit.value) void edit.save(next)
  }
  const draftISO = draft === null ? undefined : dayToISO(draft)

  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="kit-cell-edit kit-date"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${edit.labels.change}: ${label}${text ? ` (${text})` : ''}`}
        aria-busy={edit.saving || undefined}
        onClick={(event) => {
          event.stopPropagation()
          if (open) commit(draftISO)
          else setOpen(true)
        }}
      >
        {text || (
          <span className="kit-cell-edit__empty" aria-hidden="true">
            —
          </span>
        )}
      </button>
      {open && (
        <CellPopover
          anchor={anchor}
          label={label}
          width={240}
          onClose={() => commit(draftISO, false)}
          onCancel={() => commit(undefined)}
        >
          <div className="kit-popover__date">
            <input
              type="date"
              className="kit-popover__search"
              aria-label={label}
              defaultValue={dayOf(edit.value, timeZone) ?? ''}
              required={required}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                event.preventDefault()
                commit(draftISO)
              }}
            />
            {!required && edit.value && (
              <button type="button" className="kit-popover__clear" onClick={() => commit(null)}>
                {edit.labels.clear}
              </button>
            )}
          </div>
        </CellPopover>
      )}
    </>
  )
}
