import type { CollectionConfig, GlobalConfig } from 'payload'

/** Interné kolekcie Payloadu a pluginov (`payload-preferences`, `payload-mcp-api-keys` …). */
export const isInternalSlug = (slug: string) => slug.startsWith('payload-')

type SlotList = NonNullable<
  NonNullable<NonNullable<CollectionConfig['admin']>['components']>['edit']
>['beforeDocumentControls']

/**
 * Upraví `beforeDocumentControls` kolekcie (`admin.components.edit`) alebo globalu
 * (`admin.components.elements`) — jediné miesto, kde kit skladá sloty lišty dokumentu.
 */
export const mapDocControls = <T extends CollectionConfig | GlobalConfig>(
  entity: T,
  key: 'edit' | 'elements',
  update: (list: NonNullable<SlotList>) => NonNullable<SlotList>,
): T => {
  const admin = entity.admin ?? {}
  const components = (admin.components ?? {}) as Record<string, unknown>
  const group = (components[key] ?? {}) as { beforeDocumentControls?: SlotList }
  return {
    ...entity,
    admin: {
      ...admin,
      components: {
        ...components,
        [key]: { ...group, beforeDocumentControls: update(group.beforeDocumentControls ?? []) },
      },
    },
  }
}
