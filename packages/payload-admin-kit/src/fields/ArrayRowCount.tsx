'use client'

import { useFormFields } from '@payloadcms/ui'

import { formatLabel } from './model'
import type { ArrayRowCountProps } from './types'

/** „3 z max. 6“ v hlavičke array s `maxRows` (`beforeInput`, pridáva plugin kitu). */
export function ArrayRowCount({ path, max, label }: ArrayRowCountProps & { path: string }) {
  const count = useFormFields(([fields]) => {
    const state = fields[path]
    if (Array.isArray(state?.rows)) return state.rows.length
    return typeof state?.value === 'number' ? state.value : 0
  })
  return <span className="kit-array-count">{formatLabel(label, { count, max })}</span>
}
