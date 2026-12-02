import type { DefaultServerCellComponentProps } from 'payload'

import { defaultStatusLabels } from './labels'
import { StatusPill } from './Pill'
import { docStatus, statusView } from './status'
import type { StatusCellProps } from './types'

type Props = DefaultServerCellComponentProps & StatusCellProps

/**
 * Štítok stavu s bodkou pre `_status` kolekcií s draftmi. Kit ho dáva
 * do stĺpca Stav sám (`list.status`, src/list/plugin.ts).
 */
export function StatusCell({ cellData, labels, rowData }: Props) {
  const status = docStatus(rowData, cellData)
  if (!status) return null
  const { tone, label } = statusView(status, { ...defaultStatusLabels, ...labels })
  return <StatusPill tone={tone}>{label}</StatusPill>
}
