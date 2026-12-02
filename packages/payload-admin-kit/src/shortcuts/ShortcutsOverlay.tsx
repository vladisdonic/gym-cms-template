'use client'

import { useId, useRef } from 'react'

import { fill } from '../command/model'
import { useModalDialog } from '../shared/hooks'
import { useFormatKeys } from './client'
import { KeySteps } from './Kbd'
import type { GoTarget } from './model'
import type { AdminKitShortcutsLabels } from './types'

type Row = { label: string; keys: string }

function Rows({ rows, disabled }: { rows: Row[]; disabled?: boolean }) {
  return (
    <ul className="kit-keys__rows" data-disabled={disabled || undefined}>
      {rows.map((row) => (
        <li key={row.keys + row.label} className="kit-keys__row">
          <span className="kit-keys__label">{row.label}</span>
          <span className="kit-keys__keys">
            <KeySteps keys={row.keys} className="kit-keys__kbd" />
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Prehľad klávesových skratiek (`?` alebo príkaz v palete). Natívny modálny `<dialog>`
 * ako paleta: `Esc`, inertné pozadie, fokus sa vráti. Bez animácie.
 * Prepínač rýchlych skratiek jedným písmenom je predvolene vypnutý.
 */
export function ShortcutsOverlay({
  open,
  onClose,
  labels,
  targets,
  quick,
  onQuickChange,
}: {
  open: boolean
  onClose: () => void
  labels: AdminKitShortcutsLabels
  targets: readonly GoTarget[]
  quick: boolean
  onQuickChange: (value: boolean) => void
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  // Fokus na panel, nie na prvé tlačidlo (Esc): bez rámika; Tab ide na Esc a prepínač.
  const {
    ref: dialogRef,
    onClick: onDialogClick,
    onClose: onDialogClose,
  } = useModalDialog(open, { initialFocus: panelRef, onClose })
  const titleId = useId()
  const hintId = useId()
  const format = useFormatKeys()

  const everywhere: Row[] = [
    { label: labels.search, keys: 'mod+k' },
    { label: labels.dialog, keys: '?' },
  ]
  const document_: Row[] = [
    { label: labels.save, keys: 'mod+s' },
    { label: labels.writing, keys: 'mod+\\' },
    { label: labels.publish, keys: 'mod+enter' },
  ]
  const palette: Row[] = [
    { label: labels.move, keys: 'up down' },
    { label: labels.open, keys: 'enter' },
    { label: labels.newWindow, keys: 'mod+enter' },
    { label: labels.close, keys: 'esc' },
  ]
  const quickRows: Row[] = [
    ...targets.map((t) => ({ label: t.label, keys: `g ${t.key}` })),
    { label: labels.newRecord, keys: 'n' },
  ]

  return (
    <dialog
      ref={dialogRef}
      className="kit-keys"
      aria-labelledby={titleId}
      onClick={onDialogClick}
      onClose={onDialogClose}
    >
      {open && (
        <div className="kit-keys__panel" ref={panelRef} tabIndex={-1}>
          <header className="kit-keys__head">
            <h2 className="kit-keys__title" id={titleId}>
              {labels.dialog}
            </h2>
            <button
              type="button"
              className="kit-keys__esc"
              aria-label={labels.close}
              onClick={() => dialogRef.current?.close()}
            >
              {format('esc')}
            </button>
          </header>

          <div className="kit-keys__body">
            <div className="kit-keys__col">
              <section className="kit-keys__group">
                <h3 className="kit-keys__lab">{labels.groupEverywhere}</h3>
                <Rows rows={everywhere} />
              </section>
              <section className="kit-keys__group">
                <h3 className="kit-keys__lab">{labels.groupDocument}</h3>
                <Rows rows={document_} />
              </section>
              <section className="kit-keys__group">
                <h3 className="kit-keys__lab">{labels.groupPalette}</h3>
                <Rows rows={palette} />
              </section>
            </div>

            <section className="kit-keys__group kit-keys__col">
              <h3 className="kit-keys__lab">{labels.groupQuick}</h3>
              <label className="kit-keys__switch">
                <input
                  type="checkbox"
                  role="switch"
                  className="kit-keys__toggle"
                  checked={quick}
                  aria-describedby={hintId}
                  onChange={(e) => onQuickChange(e.target.checked)}
                />
                <span className="kit-keys__switch-text">
                  <span className="kit-keys__switch-label">{labels.quick}</span>
                  <span className="kit-keys__hint" id={hintId}>
                    {fill(labels.quickHint, { mod: format('mod') })}
                  </span>
                </span>
              </label>
              <Rows rows={quickRows} disabled={!quick} />
            </section>
          </div>
        </div>
      )}
    </dialog>
  )
}
