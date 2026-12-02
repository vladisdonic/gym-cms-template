import type { ArrayField, Block, Config, CustomComponent, Field } from 'payload'

import type { AdminKitOptions } from '../types'
import { fieldsLabels } from './labels'
import type { AdminKitFieldsLabels, ArrayRowCountProps, ArrayRowLabelProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

const TITLE_TYPES = new Set(['text', 'textarea', 'email'])

/**
 * Pole, ktorého hodnota je titulok riadku: prvé text/textarea/email na úrovni riadku
 * (aj v nepomenovanom `row`/`collapsible`/záložke), nie v pomenovanej skupine.
 */
export const rowTitleField = (fields: Field[]): string | undefined => {
  for (const field of fields) {
    if (TITLE_TYPES.has(field.type) && 'name' in field) return field.name
    if ((field.type === 'row' || field.type === 'collapsible') && 'fields' in field) {
      const inner = rowTitleField(field.fields)
      if (inner) return inner
    }
    if (field.type === 'tabs') {
      for (const tab of field.tabs) {
        if ('name' in tab && tab.name) continue
        const inner = rowTitleField(tab.fields)
        if (inner) return inner
      }
    }
  }
  return undefined
}

const singularLabel = (field: ArrayField): string | undefined => {
  const singular = field.labels?.singular
  if (typeof singular === 'string') return singular
  return typeof field.label === 'string' ? field.label : undefined
}

/** Číslovaný titulok riadku a počet „3 z max. 6“ (ak pole nemá vlastný RowLabel). */
const decorateArray = (field: ArrayField, labels: AdminKitFieldsLabels): ArrayField => {
  const components = field.admin?.components ?? {}
  const next = { ...components }
  if (!components.RowLabel) {
    const props: ArrayRowLabelProps = {}
    const title = rowTitleField(field.fields)
    const fallback = singularLabel(field)
    if (title) props.title = title
    if (fallback) props.fallback = fallback
    next.RowLabel = { path: `${RSC}#ArrayRowLabel`, clientProps: props }
  }
  const { maxRows, minRows } = field
  if (typeof maxRows === 'number' && maxRows !== minRows) {
    const props: ArrayRowCountProps = { max: maxRows, label: labels.rowCount }
    const count: CustomComponent = { path: `${RSC}#ArrayRowCount`, clientProps: props }
    next.beforeInput = [...(components.beforeInput ?? []), count]
  }
  return { ...field, admin: { ...field.admin, components: next } }
}

/** Prejde polia do hĺbky; nezmenené pole vráti v rovnakej referencii. */
export const decorateFields = (fields: Field[], labels: AdminKitFieldsLabels): Field[] => {
  let changed = false
  const out = fields.map((field) => {
    const next = decorateField(field, labels)
    if (next !== field) changed = true
    return next
  })
  return changed ? out : fields
}

/** Bloky s číslovanými riadkami array (aj Lexical bloky cez `kitField.blocks`). */
export const decorateBlocks = <T extends Block | string>(
  blocks: T[],
  labels: AdminKitFieldsLabels,
): T[] => {
  let changed = false
  const out = blocks.map((block) => {
    if (typeof block === 'string') return block
    const fields = decorateFields(block.fields, labels)
    if (fields === block.fields) return block
    changed = true
    return { ...(block as Block), fields } as T
  })
  return changed ? out : blocks
}

const decorateField = (field: Field, labels: AdminKitFieldsLabels): Field => {
  switch (field.type) {
    case 'array': {
      const fields = decorateFields(field.fields, labels)
      return decorateArray(fields === field.fields ? field : { ...field, fields }, labels)
    }
    case 'group':
    case 'row':
    case 'collapsible': {
      const fields = decorateFields(field.fields, labels)
      return fields === field.fields ? field : ({ ...field, fields } as Field)
    }
    case 'tabs': {
      let changed = false
      const tabs = field.tabs.map((tab) => {
        const fields = decorateFields(tab.fields, labels)
        if (fields === tab.fields) return tab
        changed = true
        return { ...tab, fields }
      })
      return changed ? { ...field, tabs } : field
    }
    case 'blocks': {
      const blocks = decorateBlocks(field.blocks, labels) as Block[]
      return blocks === field.blocks ? field : { ...field, blocks }
    }
    default:
      return field
  }
}

/**
 * Sada polí: doména pre prefix URL (`config.custom.adminKit.domain`, číta ju
 * `PrefixField`) a číslované riadky polí array. Vzhľad je v `styles/fields.css`.
 */
export const withFields = (
  config: Config,
  { brand, fields: options = {} }: Pick<AdminKitOptions, 'brand' | 'fields'>,
): Config => {
  const custom = config.custom ?? {}
  const kit = (custom.adminKit ?? {}) as Record<string, unknown>
  let out: Config = brand.domain
    ? { ...config, custom: { ...custom, adminKit: { ...kit, domain: brand.domain } } }
    : config
  if (options.arrays === false) return out

  const labels = fieldsLabels(options.labels)
  const mapFields = <T extends { fields: Field[] }>(items: T[] | undefined): T[] | undefined => {
    if (!items) return items
    let changed = false
    const next = items.map((item) => {
      const fields = decorateFields(item.fields, labels)
      if (fields === item.fields) return item
      changed = true
      return { ...item, fields }
    })
    return changed ? next : items
  }

  const collections = mapFields(out.collections)
  const globals = mapFields(out.globals)
  const blocks = mapFields(out.blocks)
  if (collections !== out.collections) out = { ...out, collections }
  if (globals !== out.globals) out = { ...out, globals }
  if (blocks !== out.blocks) out = { ...out, blocks }
  return out
}
