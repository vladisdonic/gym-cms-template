import type { AdminKitFieldsLabels } from './types'

/** Slovenské defaulty textov sady polí. */
export const defaultFieldsLabels: AdminKitFieldsLabels = {
  characters: 'znakov',
  rowCount: '{count} z max. {max}',
  decrease: 'Znížiť',
  increase: 'Zvýšiť',
}

export const fieldsLabels = (labels?: Partial<AdminKitFieldsLabels>): AdminKitFieldsLabels => ({
  ...defaultFieldsLabels,
  ...labels,
})
