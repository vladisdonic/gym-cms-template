import type { CollectionConfig, Config } from 'payload'

import { defaultVersionsLabels } from './labels'
import type { AdminKitVersionsOptions, VersionsKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

const hasVersions = (collection: CollectionConfig) => Boolean(collection.versions)

export const versionsProps = (options: AdminKitVersionsOptions = {}): VersionsKitProps => ({
  ...(options.timeZone ? { timeZone: options.timeZone } : {}),
  labels: { ...defaultVersionsLabels, ...options.labels },
})

/**
 * Zoznam verzií kitu namiesto tabuľky Payloadu (`views.edit.versions`)
 * pre kolekcie s verziami. Porovnanie (`/versions/:id`) ostáva Payloadu, prestyluje ho
 * `styles/versions.css`. Vlastný view projektu má prednosť; `versions: false` = bez zmeny.
 */
export const withVersions = (config: Config, options?: AdminKitVersionsOptions | false): Config => {
  if (options === false) return config
  const only = options?.collections ? new Set(options.collections) : null
  const kit = versionsProps(options)
  return {
    ...config,
    collections: (config.collections ?? []).map((collection) => {
      if (!hasVersions(collection) || (only && !only.has(collection.slug))) return collection
      const admin = collection.admin ?? {}
      const components = admin.components ?? {}
      const views = components.views ?? {}
      const edit = (views.edit ?? {}) as { root?: unknown; versions?: { Component?: unknown } }
      if (edit.root || edit.versions?.Component) return collection
      return {
        ...collection,
        admin: {
          ...admin,
          components: {
            ...components,
            views: {
              ...views,
              edit: {
                ...edit,
                versions: {
                  ...edit.versions,
                  Component: { path: `${RSC}#VersionsView`, serverProps: { kit } },
                },
              } as NonNullable<typeof views.edit>,
            },
          },
        },
      }
    }),
  }
}
