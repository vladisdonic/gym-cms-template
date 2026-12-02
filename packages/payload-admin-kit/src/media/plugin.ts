import type { CollectionConfig, Config } from 'payload'

import { defaultMediaLabels } from './labels'
import type { AdminKitMediaOptions, MediaKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

const isUpload = (collection: CollectionConfig) => Boolean(collection.upload)

/**
 * Knižnica médií: upload kolekcie dostanú vlastný List view s mriežkou,
 * filtrami typu a detailom (alt text, bod záujmu). Vlastný List view projektu má prednosť;
 * `media: false` modul vypne.
 */
export const withMedia = (config: Config, options: AdminKitMediaOptions | false = {}): Config => {
  if (options === false) return config
  const kit: MediaKitProps = {
    altField: options.altField ?? 'alt',
    labels: {
      ...defaultMediaLabels,
      ...options.labels,
      files: { ...defaultMediaLabels.files, ...options.labels?.files },
    },
  }
  const only = options.collections ? new Set(options.collections) : null

  const collections = config.collections?.map((collection) => {
    if (!isUpload(collection) || (only && !only.has(collection.slug))) return collection
    const views = collection.admin?.components?.views
    if (views?.list?.Component) return collection
    return {
      ...collection,
      admin: {
        ...collection.admin,
        components: {
          ...collection.admin?.components,
          views: {
            ...views,
            list: {
              ...views?.list,
              Component: { path: `${RSC}#MediaListView`, serverProps: { kit } },
            },
          },
        },
      },
    }
  })

  return collections ? { ...config, collections } : config
}
