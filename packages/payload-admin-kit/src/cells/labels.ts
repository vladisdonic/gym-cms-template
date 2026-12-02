import type { StatusLabels, ToggleCellLabels } from './types'

/** Slovenské defaulty textov Cell komponentov. */
export const defaultToggleLabels: ToggleCellLabels = {
  on: 'Áno',
  off: 'Nie',
}

/** Stav dokumentu. */
export const defaultStatusLabels: StatusLabels = {
  published: 'Publikované',
  draft: 'Koncept',
  // Payload: najnovšia verzia je koncept a dokument už mal publikovanú verziu
  changed: 'Koncept (má publikovanú verziu)',
}
