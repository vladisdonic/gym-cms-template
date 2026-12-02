import type {
  DefaultCellComponentProps,
  DefaultServerCellComponentProps,
  PayloadComponent,
} from 'payload'

import type {
  DateCellProps,
  PersonCellProps,
  PillCellProps,
  StatusCellProps,
  TimeCellProps,
  TitleCellProps,
  ToggleCellProps,
} from './types'

export type * from './types'
export { PILL_COLORS } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/** Typ `admin.components.Cell` v Payloade. */
export type CellComponent = PayloadComponent<
  DefaultServerCellComponentProps,
  DefaultCellComponentProps
>

/**
 * Pomocníci pre `admin.components.Cell` pri poliach. Komponenty sú server komponenty kitu,
 * nastavenia idú cez `clientProps` (musia byť serializovateľné).
 *
 *   { name: 'category', type: 'select', admin: { components: { Cell: pillCell({ colors }) } } }
 */
const cell = (exportName: string, props: object): CellComponent => ({
  path: `${RSC}#${exportName}`,
  clientProps: props,
})

/** Farebný štítok pre select (aj `hasMany`) alebo pre hodnotu z prepojeného dokumentu. */
export const pillCell = (props: PillCellProps = {}) => cell('PillCell', props)

/** Avatar (obrázok alebo iniciály) a meno — pre relationship alebo pre meno samotného záznamu. */
export const personCell = (props: PersonCellProps = {}) => cell('PersonCell', props)

/** Čas s tabuľkovými číslicami. */
export const timeCell = (props: TimeCellProps = {}) => cell('TimeCell', props)

/** Dátum „3. 10. 2026“; s `editable` výber dňa priamo v zozname. */
export const dateCell = (props: DateCellProps = {}) => cell('DateCell', props)

/** Prepínač pre checkbox; s `editable` sa dá prepnúť priamo v zozname. */
export const toggleCell = (props: ToggleCellProps = {}) => cell('ToggleCell', props)

/** Štítok stavu s bodkou (`_status`); kit ho kolekciám s draftmi pridá sám (`list.status`). */
export const statusCell = (props: StatusCellProps = {}) => cell('StatusCell', props)

/** Náhľad obrázka 44 × 32 a titulok — pre stĺpec s `useAsTitle`. */
export const titleCell = (props: TitleCellProps) => cell('TitleCell', props)
