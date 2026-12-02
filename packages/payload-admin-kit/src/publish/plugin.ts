import type { CollectionConfig, Config } from 'payload'

import { writingUrl } from '../edit/plugin'
import { defaultPublishLabels } from './labels'
import type { AdminKitPublishCollection, AdminKitPublishOptions, PublishKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

const hasDrafts = (collection: CollectionConfig) =>
  Boolean(
    collection.versions && typeof collection.versions === 'object' && collection.versions.drafts,
  )

/** Props tlačidla jednej kolekcie: nadpis, kontroly a adresa (pole `slug`, ak existuje). */
export const publishProps = (
  collection: Pick<CollectionConfig, 'fields'>,
  own: AdminKitPublishCollection | true,
  options: AdminKitPublishOptions,
  domain?: string,
): PublishKitProps => {
  const settings = own === true ? {} : own
  const labels = { ...defaultPublishLabels, ...options.labels }
  const url = settings.url === false ? undefined : writingUrl(collection, { url: settings.url })
  return {
    title: settings.title ?? labels.title,
    checks: settings.checks ?? [],
    ...(domain ? { domain } : {}),
    ...(url ? { url: { slug: url.slug ?? 'slug', prefix: url.prefix ?? '' } } : {}),
    labels,
  }
}

/**
 * Dialóg publikovania: kolekciám z `publish.collections`, ktoré majú drafty, nahradí
 * `admin.components.edit.PublishButton` tlačidlom kitu (obaľuje Payloadovo). Vlastné tlačidlo
 * projektu má prednosť. Schéma sa nemení.
 */
export const withPublish = (
  config: Config,
  options?: AdminKitPublishOptions,
  domain?: string,
): Config => {
  if (!options) return config
  return {
    ...config,
    collections: (config.collections ?? []).map((collection) => {
      const own = options.collections[collection.slug]
      if (!own || !hasDrafts(collection)) return collection
      const admin = collection.admin ?? {}
      const components = admin.components ?? {}
      const edit = components.edit ?? {}
      if (edit.PublishButton) return collection
      const kit = publishProps(collection, own, options, domain)
      return {
        ...collection,
        admin: {
          ...admin,
          components: {
            ...components,
            edit: {
              ...edit,
              PublishButton: { path: `${RSC}#PublishButton`, clientProps: { kit } },
            },
          },
        },
      }
    }),
  }
}
