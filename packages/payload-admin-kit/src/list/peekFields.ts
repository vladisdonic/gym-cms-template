/**
 * Polia upraviteľného peeku bez Reactu (unit testy): z \`workspace.peek\` a polí kolekcie
 * popisy editorov, ktoré ide poslať klientovi. Farby, fotka a časové pásmo sa berú z bunky
 * kitu poľa (\`pillCell\`, \`personCell\`, \`dateCell\`), aby peek vyzeral ako tabuľka.
 */
import type { Field, FlattenedField } from 'payload'

import type { PillColor } from '../cells/types'
import type { FilterFieldDef } from './filters'
import { type KitI18n, translate } from '../shared/text'

type Base = { name: string; label: string; required: boolean }

export type PeekField =
  | (Base & { kind: 'toggle' })
  | (Base & { kind: 'select'; options: Array<{ value: string; label: string; color: PillColor }> })
  | (Base & { kind: 'relation'; relationTo: string; titleField: string; imagePath?: string })
  | (Base & { kind: 'date'; timeZone?: string })
  | (Base & { kind: 'text'; number: boolean })

type CellProps = { colors?: Record<string, PillColor>; imagePath?: string; timeZone?: string }

const cellProps = (field: FlattenedField): CellProps => {
  const cell = (field as { admin?: { components?: { Cell?: unknown } } }).admin?.components?.Cell
  const props =
    cell && typeof cell === 'object' ? (cell as { clientProps?: unknown }).clientProps : undefined
  return props && typeof props === 'object' ? (props as CellProps) : {}
}

/**
 * Popisy polí peeku v poradí z configu. Neznáme pole alebo nepodporovaný typ je chyba
 * configu (\`withList\` ju zachytí už pri štarte, \`assertPeekFields\`).
 */
export const resolvePeekFields = (
  fields: FlattenedField[],
  names: string[],
  {
    i18n,
    useAsTitle,
    timeZone,
  }: { i18n?: KitI18n; useAsTitle: (slug: string) => string | undefined; timeZone?: string },
): PeekField[] =>
  names.map((name): PeekField => {
    const field = fields.find((f) => f.name === name)
    if (!field) throw new Error(`list.workspace.peek: pole „${name}“ nie je v kolekcii`)
    const base: Base = {
      name,
      label: translate('label' in field ? field.label : undefined, i18n) || name,
      required: 'required' in field && field.required === true,
    }
    const props = cellProps(field)
    switch (field.type) {
      case 'checkbox':
        return { ...base, kind: 'toggle' }
      case 'select':
        if (field.hasMany) break
        return {
          ...base,
          kind: 'select',
          options: field.options.map((option) => {
            const value = typeof option === 'string' ? option : option.value
            const label =
              typeof option === 'string' ? option : translate(option.label, i18n) || value
            return { value, label, color: props.colors?.[value] ?? 'gray' }
          }),
        }
      case 'relationship':
        if (field.hasMany || typeof field.relationTo !== 'string') break
        return {
          ...base,
          kind: 'relation',
          relationTo: field.relationTo,
          titleField: useAsTitle(field.relationTo) ?? 'id',
          ...(props.imagePath ? { imagePath: props.imagePath } : {}),
        }
      case 'date':
        return { ...base, kind: 'date', timeZone: props.timeZone ?? timeZone }
      case 'text':
      case 'email':
        if ('hasMany' in field && field.hasMany) break
        return { ...base, kind: 'text', number: false }
      case 'number':
        if (field.hasMany) break
        return { ...base, kind: 'text', number: true }
    }
    throw new Error(`list.workspace.peek: pole „${name}“ (${field.type}) sa v peeku upraviť nedá`)
  })

/** Polia dotazu peeku: len peek, titulok, obrázok a stav (nie celý článok s textom). */
export const peekSelect = (names: Array<string | undefined>): Record<string, true> =>
  Object.fromEntries(
    names.filter((n): n is string => Boolean(n)).map((n) => [n.split('.')[0], true]),
  )

/** Pomenované polia najvyššej úrovne (cez riadky, collapsible a nepomenované záložky). */
export const topLevelFieldNames = (fields: Field[]): string[] =>
  fields.flatMap((field): string[] => {
    if ('name' in field && field.name) return [field.name]
    if (field.type === 'row' || field.type === 'collapsible')
      return topLevelFieldNames(field.fields)
    if (field.type === 'tabs') {
      return field.tabs.flatMap((tab) =>
        'name' in tab && tab.name ? [tab.name] : topLevelFieldNames(tab.fields),
      )
    }
    return []
  })

/**
 * Polia pre „+ Filter“: najvyššia úroveň, viditeľné a filtrovateľné v zozname, jedna
 * hodnota. Pri draftoch aj stav (`_status`: Publikované / Koncept).
 */
export const resolveFilterFields = (
  fields: FlattenedField[],
  {
    i18n,
    useAsTitle,
    status,
  }: {
    i18n?: KitI18n
    useAsTitle: (slug: string) => string | undefined
    /** Popisky stavu, ak má kolekcia drafty. */
    status?: { label: string; published: string; draft: string }
  },
): FilterFieldDef[] => {
  const defs = fields.flatMap((field): FilterFieldDef[] => {
    const admin = (field as { admin?: Record<string, unknown> }).admin ?? {}
    if (
      field.name === 'id' ||
      field.name === '_status' ||
      admin.hidden ||
      admin.disabled ||
      admin.disableListFilter ||
      ('virtual' in field && field.virtual)
    ) {
      return []
    }
    const label = translate('label' in field ? field.label : undefined, i18n) || field.name
    const base = { name: field.name, label }
    switch (field.type) {
      case 'checkbox':
        return [{ ...base, kind: 'checkbox' }]
      case 'select':
        return field.hasMany
          ? []
          : [
              {
                ...base,
                kind: 'select',
                options: field.options.map((o) =>
                  typeof o === 'string'
                    ? { value: o, label: o }
                    : { value: o.value, label: translate(o.label, i18n) || o.value },
                ),
              },
            ]
      case 'relationship':
        return field.hasMany || typeof field.relationTo !== 'string'
          ? []
          : [
              {
                ...base,
                kind: 'relation',
                relationTo: field.relationTo,
                titleField: useAsTitle(field.relationTo) ?? 'id',
              },
            ]
      case 'date':
        return [{ ...base, kind: 'date' }]
      case 'text':
      case 'textarea':
      case 'email':
        return 'hasMany' in field && field.hasMany ? [] : [{ ...base, kind: 'text' }]
      case 'number':
        return field.hasMany ? [] : [{ ...base, kind: 'number' }]
      default:
        return []
    }
  })
  return status
    ? [
        {
          name: '_status',
          label: status.label,
          kind: 'select',
          options: [
            { value: 'published', label: status.published },
            { value: 'draft', label: status.draft },
          ],
        },
        ...defs,
      ]
    : defs
}

/** Polia najvyššej úrovne s bunkou kitu `editable: true` (úprava priamo v bunke, L1). */
export const editableCellFields = (fields: Field[]): string[] =>
  fields.flatMap((field): string[] => {
    if ('name' in field && field.name) {
      const cell = (field as { admin?: { components?: { Cell?: unknown } } }).admin?.components
        ?.Cell
      const props =
        cell && typeof cell === 'object'
          ? (cell as { clientProps?: { editable?: unknown } }).clientProps
          : undefined
      return props?.editable === true ? [field.name] : []
    }
    if (field.type === 'row' || field.type === 'collapsible')
      return editableCellFields(field.fields)
    if (field.type === 'tabs') {
      return field.tabs.flatMap((tab) =>
        'name' in tab && tab.name ? [] : editableCellFields(tab.fields),
      )
    }
    return []
  })

/** Pomenované pole najvyššej úrovne podľa mena (cez riadky, collapsible a nepomenované záložky). */
export const findTopLevelField = (fields: Field[], name: string): Field | undefined => {
  for (const field of fields) {
    if ('name' in field && field.name) {
      if (field.name === name) return field
      continue
    }
    const nested =
      field.type === 'row' || field.type === 'collapsible'
        ? findTopLevelField(field.fields, name)
        : field.type === 'tabs'
          ? field.tabs
              .filter((tab) => !('name' in tab && tab.name))
              .map((tab) => findTopLevelField(tab.fields, name))
              .find(Boolean)
          : undefined
    if (nested) return nested
  }
  return undefined
}
