'use client'

import { useFormFields } from '@payloadcms/ui'

import { defaultFieldsLabels } from './labels'
import { charLength, counterState } from './model'
import type { CharCounterProps } from './types'

/**
 * Počítadlo znakov „42 / 60“. Payload ho vykreslí ako
 * `afterInput`; CSS (`.kit-counter`) ho posadí do riadku labelu vpravo.
 */
export function CharCounter({ path, max, min, labels }: CharCounterProps & { path: string }) {
  const value = useFormFields(([fields]) => fields[path]?.value)
  const length = charLength(value)
  const text = labels?.characters ?? defaultFieldsLabels.characters
  return (
    <span className="kit-counter" data-state={counterState(length, { min, max })}>
      {length} / {max}
      <span className="kit-sr"> {text}</span>
    </span>
  )
}
