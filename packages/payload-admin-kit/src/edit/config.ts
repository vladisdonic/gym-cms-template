import type { Block, BlocksField, Field } from 'payload'

import { defaultEditLabels } from './labels'
import type { AdminKitEditLabels, BlockPreviewFields, BlockPreviewProps } from './types'

export type { BlockPreviewFields } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/** Trieda poľa `blocks` v podobe dokumentu (štýly v `styles/edit.css`). */
export const DOC_BLOCKS_CLASS = 'kit-doc-blocks'

const singular = (block: Block): string => {
  const label = block.labels?.singular
  if (typeof label === 'string') return label
  if (label && typeof label === 'object') {
    const byLang = label as Record<string, string>
    return byLang.sk ?? Object.values(byLang)[0] ?? block.slug
  }
  return block.slug
}

/** Pole na ceste `a.b` v konfigurácii (cez group, row, collapsible, tabs bez mena). */
export const fieldAt = (fields: Field[], path: string): Field | undefined => {
  const [head, ...rest] = path.split('.')
  for (const field of fields) {
    if ('name' in field && field.name === head) {
      if (!rest.length) return field
      return 'fields' in field ? fieldAt(field.fields, rest.join('.')) : undefined
    }
    if (!('name' in field) || !field.name) {
      if ('fields' in field) {
        const inner = fieldAt(field.fields, path)
        if (inner) return inner
      }
      if (field.type === 'tabs') {
        for (const tab of field.tabs) {
          if ('name' in tab && tab.name) continue
          const inner = fieldAt(tab.fields, path)
          if (inner) return inner
        }
      }
    }
  }
  return undefined
}

/**
 * Blok poľa `blocks` s náhľadom namiesto zbaleného riadku (R5, návrh ; D4 = bez zmeny
 * schémy). Mení len `admin.components.Label`:
 *
 *   documentBlock(HeroBlock, { kicker: 'eyebrow', title: 'title', text: 'lead', image: 'photo' })
 *
 * Pole `blocks` k tomu dostane `documentBlocks(field)` (trieda + zbalené riadky).
 */
export const documentBlock = (
  block: Block,
  preview: BlockPreviewFields,
  labels: Partial<Pick<AdminKitEditLabels, 'emptyBlock'>> = {},
): Block => {
  const upload = preview.image ? fieldAt(block.fields, preview.image) : undefined
  const relationTo =
    upload?.type === 'upload' && typeof upload.relationTo === 'string'
      ? upload.relationTo
      : undefined
  const props: BlockPreviewProps = {
    ...preview,
    label: singular(block),
    ...(relationTo ? { imageCollection: relationTo } : {}),
    labels: { emptyBlock: labels.emptyBlock ?? defaultEditLabels.emptyBlock },
  }
  return {
    ...block,
    admin: {
      ...block.admin,
      components: {
        ...block.admin?.components,
        Label: { path: `${RSC}#BlockPreview`, clientProps: props },
      },
    },
  }
}

/** Pole `blocks` ako dokument: riadky začínajú zbalené (náhľad), formulár po kliknutí. */
export const documentBlocks = <T extends BlocksField>(field: T): T => {
  const className = [field.admin?.className, DOC_BLOCKS_CLASS].filter(Boolean).join(' ')
  return { ...field, admin: { ...field.admin, className, initCollapsed: true } }
}
