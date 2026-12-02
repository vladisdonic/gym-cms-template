import type { DocStatus, StatusLabels, StatusTone } from './types'

/** Tón štítku podľa stavu. */
export const STATUS_TONE: Record<DocStatus, StatusTone> = {
  published: 'ok',
  draft: 'warn',
  changed: 'info',
}

/**
 * Stav riadku zoznamu. Payload v zozname dopĺňa `_displayStatus` (`changed` = koncept
 * dokumentu, ktorý už mal publikovanú verziu), inak platí `_status`.
 */
export const docStatus = (row: unknown, fallback?: unknown): DocStatus | undefined => {
  const doc = row && typeof row === 'object' ? (row as Record<string, unknown>) : {}
  const value = doc._displayStatus ?? doc._status ?? fallback
  return value === 'published' || value === 'draft' || value === 'changed' ? value : undefined
}

export const statusView = (status: DocStatus, labels: StatusLabels) => ({
  tone: STATUS_TONE[status],
  label: labels[status],
})
