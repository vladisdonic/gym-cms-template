import type { Access, CollectionConfig, Field } from 'payload'

import { type Entities, toCamelCase } from './entities'
import type { McpKitLabels, McpKitOptions } from './types'

export const KEYS_SLUG = 'payload-mcp-api-keys'

/**
 * Polia pluginu po slovensky: skupiny oprávnení majú názov kolekcie/globalu, checkboxy sú
 * predvolene zapnuté (prístup aj tak obmedzuje rola používateľa) a zbalené v bočnom paneli.
 */
const localize = (fields: Field[], entities: Entities, labels: McpKitLabels): Field[] => {
  const titles = new Map(
    [...entities.collections, ...entities.globals].map((e) => [toCamelCase(e.slug), e.title]),
  )
  const operations = labels.operations as Record<string, string>

  return fields.map((field): Field => {
    if ('name' in field && field.name === 'user') {
      return {
        ...field,
        label: labels.keyUser,
        admin: { ...field.admin, description: labels.keyUserDescription },
      } as Field
    }
    if ('name' in field && field.name === 'label' && field.type === 'text') {
      return {
        ...field,
        label: labels.keyLabel,
        admin: { ...field.admin, description: labels.keyLabelDescription },
      }
    }
    if ('name' in field && field.name === 'description' && field.type === 'text') {
      return {
        ...field,
        label: labels.keyDescription,
        admin: { ...field.admin, description: undefined },
      }
    }
    if (field.type !== 'collapsible') return field

    const group = field.fields[0]
    if (!group || group.type !== 'group' || !('name' in group)) return field

    const checkboxes = (names: Record<string, string>) =>
      group.fields.map((f): Field =>
        f.type === 'checkbox'
          ? {
              ...f,
              label: names[f.name] ?? f.label,
              defaultValue: true,
              admin: { ...f.admin, description: undefined },
            }
          : f,
      )

    if (group.name === 'payload-mcp-tool') {
      return {
        ...field,
        label: labels.toolsGroup,
        admin: { ...field.admin, description: undefined, initCollapsed: true },
        fields: [{ ...group, fields: checkboxes(labels.tools) }],
      }
    }

    const title = titles.get(group.name)
    if (!title) return field
    return {
      ...field,
      label: title,
      admin: { ...field.admin, initCollapsed: true },
      fields: [{ ...group, label: false, fields: checkboxes(operations) }],
    }
  })
}

/**
 * Úprava kolekcie API kľúčov pluginu (spec 5.3): skupina a texty v admine, pôvod kľúča,
 * jednorazový identifikátor OAuth kódu a prístup „admin všetky, ostatní svoje“.
 */
export const keysCollection =
  (
    options: Pick<McpKitOptions, 'adminGroup' | 'isAdmin'> & { hidden?: boolean },
    labels: McpKitLabels,
    entities: Entities,
  ) =>
  (collection: CollectionConfig): CollectionConfig => {
    const isAdmin = options.isAdmin ?? (() => false)
    const ownOrAdmin: Access = ({ req }) => {
      if (!req.user) return false
      if (isAdmin(req.user)) return true
      return { user: { equals: req.user.id } }
    }

    return {
      ...collection,
      labels: { singular: labels.keysSingular, plural: labels.keysPlural },
      admin: {
        ...collection.admin,
        description: labels.keysDescription,
        ...(options.adminGroup ? { group: options.adminGroup } : {}),
        defaultColumns: ['label', 'user', 'source', 'updatedAt'],
        // Pri vypnutom MCP kolekcia ostáva kvôli schéme, v menu nie je.
        ...(options.hidden ? { hidden: true } : {}),
      },
      access: {
        ...collection.access,
        read: ownOrAdmin,
        update: ownOrAdmin,
        delete: ownOrAdmin,
        unlock: ownOrAdmin,
      },
      fields: [
        ...localize(collection.fields, entities, labels),
        {
          name: 'source',
          type: 'select',
          label: labels.keySource,
          defaultValue: 'manual',
          options: [
            { label: labels.keySourceManual, value: 'manual' },
            { label: labels.keySourceOauth, value: 'oauth' },
          ],
          access: { create: () => false, update: () => false },
          admin: { position: 'sidebar', readOnly: true },
        },
        {
          // `jti` OAuth kódu: unikátnosť zaručí, že kód sa vymení za kľúč len raz.
          name: 'oauthJti',
          type: 'text',
          unique: true,
          index: true,
          access: { create: () => false, update: () => false, read: () => false },
          admin: { hidden: true },
        },
      ],
    }
  }
