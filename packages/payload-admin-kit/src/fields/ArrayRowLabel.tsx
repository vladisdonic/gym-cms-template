'use client'

import { useRowLabel, useTranslation } from '@payloadcms/ui'

import { getPath, rowNumberText, rowTitle } from './model'
import type { ArrayRowLabelProps } from './types'

/**
 * Titulok riadku array: číslo „01“ a text z poľa
 * riadku (`title`), inak `fallback` (jednotné číslo poľa). Pridáva ho plugin kitu.
 */
export function ArrayRowLabel({ title, fallback }: ArrayRowLabelProps) {
  const { data, rowNumber } = useRowLabel<Record<string, unknown>>()
  const { t } = useTranslation()
  const text = (title ? rowTitle(getPath(data, title)) : undefined) ?? fallback ?? t('general:row')
  return (
    <span className="kit-row-label">
      <span className="kit-row-label__no">{rowNumberText(rowNumber ?? 0)}</span>
      <span className="kit-row-label__title">{text}</span>
    </span>
  )
}
