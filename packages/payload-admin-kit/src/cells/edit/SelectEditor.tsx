'use client'

import { type ReactNode, useRef, useState } from 'react'

import { Pill } from '../Pill'
import type { PillColor } from '../types'
import { CellPopover, moveOptionFocus } from './Popover'
import { type CellEditTarget, useCellEdit } from './useCellEdit'

export type SelectOption = { value: string; label: string; color: PillColor }

type Props = CellEditTarget & {
  /** Po úspešnom uložení (peek si dokument načíta znova). */
  onSaved?: () => void
  value: string | null
  label: string
  options: SelectOption[]
  required?: boolean
}

/** Štítok selectu, ktorý po kliku ponúkne možnosti. Len jedna hodnota (nie `hasMany`). */
export function SelectEditor({ value, label, options, required, onSaved, ...target }: Props) {
  const edit = useCellEdit(target, value, { onSaved })
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)

  const current = options.find((o) => o.value === edit.value)
  const pill = current ? (
    <Pill color={current.color}>{current.label}</Pill>
  ) : edit.value ? (
    <Pill>{edit.value}</Pill>
  ) : null

  if (!edit.editable) return pill ? <span className="kit-pills">{pill}</span> : null

  const choose = (next: string | null) => {
    setOpen(false)
    anchor.current?.focus()
    if (next !== edit.value) void edit.save(next)
  }

  const choices: Array<{ value: string | null; node: ReactNode; key: string }> = [
    ...(required
      ? []
      : [
          {
            value: null,
            key: '∅',
            node: <span className="kit-option__none">{edit.labels.none}</span>,
          },
        ]),
    ...options.map((o) => ({
      value: o.value,
      key: o.value,
      node: <Pill color={o.color}>{o.label}</Pill>,
    })),
  ]

  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="kit-cell-edit"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${edit.labels.change}: ${label}${current ? ` (${current.label})` : ''}`}
        aria-busy={edit.saving || undefined}
        onClick={(event) => {
          event.stopPropagation()
          setOpen((o) => !o)
        }}
      >
        {pill ?? (
          <span className="kit-cell-edit__empty" aria-hidden="true">
            —
          </span>
        )}
      </button>
      {open && (
        <CellPopover anchor={anchor} label={label} onClose={() => setOpen(false)}>
          <div
            ref={list}
            role="listbox"
            aria-label={label}
            className="kit-options"
            onKeyDown={(event) => {
              if (moveOptionFocus(list.current, event.key)) event.preventDefault()
            }}
          >
            {choices.map((choice) => (
              <button
                key={choice.key}
                type="button"
                role="option"
                aria-selected={choice.value === (edit.value ?? null)}
                tabIndex={choice.value === (edit.value ?? null) ? 0 : -1}
                className="kit-option"
                onClick={() => choose(choice.value)}
              >
                {choice.node}
              </button>
            ))}
          </div>
        </CellPopover>
      )}
    </>
  )
}
