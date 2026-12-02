'use client'

import { useDocumentInfo, useDocumentTitle, useTranslation } from '@payloadcms/ui'

import { useInDrawer } from '../shared/hooks'
import { descriptionText } from './model'
import type { DocHeadingKitProps } from './types'

/**
 * Nadpis a popis záznamu pod jednoriadkovou hlavičkou (konzistencia D1/D2, návrh :
 * h1 28/600, popis 14 px). Payload ich má nad lištou dokumentu mimo formulára, preto ich kit
 * vykreslí ako prvé pole formulára a `.doc-header` Payloadu skryje (`doc-header.css`).
 * Kolekcie s režimom písania ho nemajú — titulok je tam `DocTitle`.
 */
export function DocHeading({ kit }: { kit?: DocHeadingKitProps }) {
  const inDrawer = useInDrawer()
  const { title } = useDocumentTitle()
  const { docConfig } = useDocumentInfo()
  const { i18n } = useTranslation()
  if (inDrawer) return null

  const description = descriptionText(docConfig?.admin?.description, i18n)
  return (
    <div className={kit?.srOnly ? 'kit-doc-heading kit-sr' : 'kit-doc-heading'}>
      <h1 className="kit-doc-heading__title">{title}</h1>
      {description && <p className="kit-doc-heading__description">{description}</p>}
    </div>
  )
}
