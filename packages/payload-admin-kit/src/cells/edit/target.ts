import type { DefaultServerCellComponentProps } from 'payload'

import { translate } from '../../shared/text'
import { docStatus } from '../status'
import { relationId } from '../values'
import type { CellEditTarget } from './useCellEdit'

/**
 * Cieľ úpravy pre serverovú bunku, alebo `null`, keď bunka ostane len zobrazením: úprava
 * vypnutá, prvý (prelinkovaný) stĺpec, kôš alebo riadok bez id. Oprávnenia a drawer výberu
 * overí editor v prehliadači (`useCellEdit`).
 */
export const editTarget = (
  props: DefaultServerCellComponentProps,
  editable: boolean | undefined,
): (CellEditTarget & { label: string; required: boolean }) | null => {
  const { collectionSlug, field, i18n, link, rowData, viewType } = props
  if (!editable || link || viewType === 'trash') return null
  const id = relationId(rowData?.id)
  if (id === undefined || !('name' in field) || !field.name) return null
  return {
    collection: collectionSlug,
    id,
    field: field.name,
    status: docStatus(rowData),
    label: translate('label' in field ? field.label : undefined, i18n) || field.name,
    required: 'required' in field && field.required === true,
  }
}
