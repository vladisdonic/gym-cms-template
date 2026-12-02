import type { DefaultServerCellComponentProps } from 'payload'

import { SelectEditor } from './edit/SelectEditor'
import { editTarget } from './edit/target'
import { Pill } from './Pill'
import { lookup, optionLabel } from './shared'
import type { PillCellProps } from './types'

type Props = DefaultServerCellComponentProps & PillCellProps

const present = (value: unknown): value is string | number =>
  (typeof value === 'string' && value !== '') || typeof value === 'number'

/**
 * Štítok pre select (aj `hasMany`); s `editable` výber hodnoty priamo v zozname. Popisky z `options` poľa, farba z `colors`.
 * S `from: 'relationship.pole'` ukáže hodnotu z prepojeného dokumentu (napr. UI pole).
 */
export async function PillCell(props: Props) {
  const { cellData, colors = {}, editable, field, from, i18n } = props

  // Úprava len vlastného selectu s jednou hodnotou (nie `from`, nie `hasMany`).
  const single = !from && field.type === 'select' && !('hasMany' in field && field.hasMany)
  const target = single ? editTarget(props, editable) : null
  if (target && field.type === 'select') {
    const { label, required, ...rest } = target
    const options = field.options.map((option) => {
      const value = typeof option === 'string' ? option : option.value
      return { value, label: optionLabel(field, value, i18n), color: colors[value] ?? 'gray' }
    })
    return (
      <SelectEditor
        {...rest}
        value={present(cellData) ? String(cellData) : null}
        label={label}
        options={options}
        required={required}
      />
    )
  }

  let value: unknown = cellData
  let optionsField: unknown = field
  if (from) {
    const found = await lookup(props, from)
    value = found?.value
    optionsField = found?.field
  }

  const values = (Array.isArray(value) ? value : [value]).filter(present).map(String)
  if (values.length === 0) return null

  return (
    <span className="kit-pills">
      {values.map((v) => (
        <Pill key={v} color={colors[v] ?? 'gray'}>
          {optionLabel(optionsField, v, i18n)}
        </Pill>
      ))}
    </span>
  )
}
