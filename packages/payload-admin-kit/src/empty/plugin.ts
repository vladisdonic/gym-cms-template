import type { CollectionConfig, Config } from 'payload'

import { isInternalSlug } from '../shared/slots'
import { defaultEmptyLabels } from './labels'
import type { AdminKitEmptyOptions, EmptyStateKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Prázdne stavy zoznamov: `EmptyState` na koniec `afterListTable` každej
 * kolekcie (okrem interných `payload-*`). Zobrazí sa aj pri galérii
 * a knižnici médií — oba obaly kitu odovzdávajú sloty zoznamu Payloadu ďalej.
 */
export const withEmpty = (config: Config, options: AdminKitEmptyOptions | false = {}): Config => {
  if (options === false) return config
  const labels = { ...defaultEmptyLabels, ...options.labels }
  return {
    ...config,
    collections: (config.collections ?? []).map((c): CollectionConfig => {
      if (isInternalSlug(c.slug)) return c
      const kit: EmptyStateKitProps = { labels, collection: options.collections?.[c.slug] ?? {} }
      const admin = c.admin ?? {}
      const components = admin.components ?? {}
      const existing = components.afterListTable ?? []
      return {
        ...c,
        admin: {
          ...admin,
          components: {
            ...components,
            afterListTable: [...existing, { path: `${RSC}#EmptyState`, clientProps: { kit } }],
          },
        },
      }
    }),
  }
}
