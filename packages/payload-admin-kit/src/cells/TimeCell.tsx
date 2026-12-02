import type { DefaultServerCellComponentProps } from 'payload'

import type { CellI18n } from './shared'
import type { TimeCellProps } from './types'

type Props = DefaultServerCellComponentProps & TimeCellProps

const CLOCK = /^\d{1,2}[:.]\d{2}$/

/** Text „17:00“ ostane, dátum (ISO, `Date`) → „HH:MM“ v jazyku adminu a časovom pásme. */
export const formatTime = (value: unknown, i18n?: CellI18n, timeZone?: string): string => {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'number') return String(value)
  if (typeof value === 'string' && (CLOCK.test(value.trim()) || !value.includes('T'))) {
    return value.trim()
  }
  const date = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat(i18n?.language || undefined, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(date)
}

/** Čas s tabuľkovými číslicami v `--text-2`. */
export function TimeCell({ cellData, i18n, timeZone }: Props) {
  const text = formatTime(cellData, i18n, timeZone)
  return text ? <span className="kit-time">{text}</span> : null
}
