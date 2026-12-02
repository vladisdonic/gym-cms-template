'use client'

import { useField } from '@payloadcms/ui'
import type { NumberFieldClient } from 'payload'

import { defaultFieldsLabels } from './labels'
import { stepDisabled, stepValue } from './model'
import type { StepButtonProps } from './types'

type Props = StepButtonProps & {
  path: string
  field?: Pick<NumberFieldClient, 'min' | 'max'>
  readOnly?: boolean
}

/**
 * Tlačidlo − alebo + steppera čísla. Payload ho vykreslí ako
 * `beforeInput`/`afterInput`. Mimo poradia klávesnice — v poli fungujú šípky ↑/↓.
 */
export function StepButton({ path, field, readOnly, direction, step, labels }: Props) {
  const { value, setValue } = useField<number | null>({ path })
  const limits = { step, min: field?.min, max: field?.max }
  const text = { ...defaultFieldsLabels, ...labels }
  return (
    <button
      type="button"
      tabIndex={-1}
      className={`kit-addon kit-step kit-step--${direction < 0 ? 'down' : 'up'}`}
      aria-label={direction < 0 ? text.decrease : text.increase}
      disabled={readOnly || stepDisabled(value, direction, limits)}
      onClick={() => setValue(stepValue(value, direction, limits))}
    >
      <span aria-hidden="true">{direction < 0 ? '−' : '+'}</span>
    </button>
  )
}
