'use client'

import { useConfig, useSelection } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'
import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { CellPopover, moveOptionFocus } from '../cells/edit/Popover'
import { usePeek } from './Peek'
import { useAdminNavigate, useModalDialog } from '../shared/hooks'
import { kitToast } from '../states/toast'
import { MoreIcon } from './icons'
import { useDocApi } from './mutation'
import type { AdminKitListLabels } from './types'

export type RowMenuProps = {
  collection: string
  /** Id záznamu; pri menu na riadku tabuľky sa číta až pri kliknutí (`data-id`). */
  id: () => string | null
  /** Názov záznamu do potvrdenia zmazania. */
  title: () => string
  labels: AdminKitListLabels
  canCreate: boolean
  canDelete: boolean
  /** Otvorí upraviteľný peek; bez neho položka „Náhľad“ nie je. */
  onPeek?: (docId: string) => void
  /** Posun v ručnom poradí; bez nich položky nie sú. */
  onMoveUp?: () => void
  onMoveDown?: () => void
  className?: string
}

export type RowMenuItem = 'peek' | 'open' | 'up' | 'down' | 'duplicate' | 'copy' | 'delete'

/** Položky menu podľa oprávnení (duplikát = vytvorenie, zmazanie = delete). */
export const rowMenuItems = ({
  canCreate,
  canDelete,
  peek = false,
  up = false,
  down = false,
}: {
  canCreate: boolean
  canDelete: boolean
  peek?: boolean
  /** Posun v ručnom poradí, keď sa dá. */
  up?: boolean
  down?: boolean
}): RowMenuItem[] => [
  ...(peek ? (['peek'] as const) : []),
  'open',
  ...(up ? (['up'] as const) : []),
  ...(down ? (['down'] as const) : []),
  ...(canCreate ? (['duplicate'] as const) : []),
  'copy',
  ...(canDelete ? (['delete'] as const) : []),
]

/**
 * Menu „⋯“ záznamu v zozname: otvoriť, duplikovať, kopírovať odkaz, zmazať s potvrdením.
 * Duplikát a mazanie idú cez REST Payloadu s oprávneniami prihláseného; po zmazaní sa
 * záznam vyhodí aj z výberu hromadných akcií.
 */
export function RowMenu({
  collection,
  id,
  title,
  labels,
  canCreate,
  canDelete,
  className,
  onPeek,
  onMoveUp,
  onMoveDown,
}: RowMenuProps) {
  const {
    config: { routes },
  } = useConfig()
  const navigate = useAdminNavigate()
  const router = useRouter()
  const { selected, setSelection } = useSelection()
  const peek = usePeek()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState<{ id: string; title: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  const docApi = useDocApi(collection)
  const href = (docId: string) =>
    formatAdminURL({
      adminRoute: routes.admin,
      path: `/collections/${collection}/${encodeURIComponent(docId)}`,
    })

  const act = (fn: (docId: string) => void | Promise<void>) => () => {
    const docId = id()
    setOpen(false)
    // Fokus späť na „⋯“ (Esc v potvrdení či chyba ho majú kam vrátiť).
    anchor.current?.focus()
    if (docId) void fn(docId)
  }

  const duplicate = async (docId: string) => {
    const result = await docApi.duplicate(docId)
    if (result.ok) navigate(href(String(result.data)))
    else kitToast.error(result.error || labels.actionError)
  }

  const copyLink = async (docId: string) => {
    try {
      await navigator.clipboard.writeText(new URL(href(docId), window.location.origin).href)
      kitToast.success(labels.linkCopied)
    } catch {
      kitToast.error(labels.actionError)
    }
  }

  const remove = async (docId: string) => {
    setBusy(true)
    const result = await docApi.remove(docId)
    setBusy(false)
    if (!result.ok) {
      kitToast.error(result.error || labels.actionError)
      return
    }
    // Payload drží výber podľa id; zmazaný záznam by lišta hromadných akcií ďalej rátala.
    for (const key of selected.keys()) {
      if (String(key) === docId && selected.get(key)) setSelection(key)
    }
    if (peek?.current === docId) peek.close()
    kitToast.success(labels.deleted)
    setConfirm(null)
    router.refresh()
  }

  const actions: Record<RowMenuItem, { label: string; onClick: () => void; danger?: boolean }> = {
    peek: { label: labels.peekAction, onClick: act((docId) => onPeek?.(docId)) },
    up: { label: labels.moveUp, onClick: act(() => onMoveUp?.()) },
    down: { label: labels.moveDown, onClick: act(() => onMoveDown?.()) },
    open: {
      label: labels.open,
      onClick: act((docId) => {
        navigate(href(docId))
      }),
    },
    duplicate: { label: labels.duplicate, onClick: act(duplicate) },
    copy: { label: labels.copyLink, onClick: act(copyLink) },
    delete: {
      label: labels.delete,
      danger: true,
      onClick: act((docId) => setConfirm({ id: docId, title: title() })),
    },
  }
  const items = rowMenuItems({
    canCreate,
    canDelete,
    peek: Boolean(onPeek),
    up: Boolean(onMoveUp),
    down: Boolean(onMoveDown),
  }).map((key) => ({
    key,
    ...actions[key],
  }))

  return (
    <>
      <button
        ref={anchor}
        type="button"
        className={['kit-row-menu', className].filter(Boolean).join(' ')}
        aria-label={labels.actions}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation()
          setOpen((o) => !o)
        }}
      >
        <MoreIcon />
      </button>
      {open && (
        <CellPopover
          anchor={anchor}
          label={labels.actions}
          onClose={() => setOpen(false)}
          width={200}
        >
          <div
            ref={menu}
            role="menu"
            aria-label={labels.actions}
            className="kit-options"
            onKeyDown={(event) => {
              if (moveOptionFocus(menu.current, event.key, 'menuitem')) event.preventDefault()
            }}
          >
            {items.map((item, index) => (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                tabIndex={index === 0 ? 0 : -1}
                className={item.danger ? 'kit-option kit-option--danger' : 'kit-option'}
                onClick={item.onClick}
              >
                {item.label}
              </button>
            ))}
          </div>
        </CellPopover>
      )}
      {confirm &&
        createPortal(
          <ConfirmDelete
            title={confirm.title}
            labels={labels}
            busy={busy}
            onCancel={() => setConfirm(null)}
            onConfirm={() => void remove(confirm.id)}
          />,
          document.body,
        )}
    </>
  )
}

/** Potvrdenie zmazania (natívny `<dialog>`, vzhľad dialógu publikovania). */
function ConfirmDelete({
  title,
  labels,
  busy,
  onCancel,
  onConfirm,
}: {
  title: string
  labels: AdminKitListLabels
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const titleId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const {
    ref: dialogRef,
    onClose: handleClose,
    onClick: handleClick,
  } = useModalDialog(true, { initialFocus: cancelRef, onClose: onCancel })

  return (
    <dialog
      ref={dialogRef}
      className="kit-publish kit-confirm"
      aria-labelledby={titleId}
      onClose={handleClose}
      onClick={handleClick}
    >
      <div className="kit-publish__card">
        <div className="kit-publish__head">
          <div className="kit-publish__titles">
            <h2 id={titleId} className="kit-publish__title">
              {labels.deleteTitle}
            </h2>
          </div>
        </div>
        <div className="kit-publish__body">
          <p className="kit-confirm__text">{labels.deleteText.replace('{title}', title)}</p>
        </div>
        <div className="kit-publish__foot">
          <button
            ref={cancelRef}
            type="button"
            className="kit-publish__cancel"
            onClick={() => dialogRef.current?.close()}
          >
            {labels.cancel}
          </button>
          <button
            type="button"
            className="kit-publish__confirm kit-confirm__danger"
            disabled={busy}
            onClick={onConfirm}
          >
            {labels.delete}
          </button>
        </div>
      </div>
    </dialog>
  )
}
