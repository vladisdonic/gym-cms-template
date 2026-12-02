import type { Config } from 'payload'

import { livePreview, resolveLivePreviewLabels } from './config'
import type { AdminKitLivePreviewOptions, LivePreviewFrameProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

type EditViews = { root?: unknown; livePreview?: unknown }

type WithEditViews = {
  admin?: { components?: { views?: { edit?: EditViews } } }
}

/**
 * Rám náhľadu kitu (lišta s adresou, stav, prepínač zariadení) namiesto okna Payloadu.
 * Vlastný `views.edit.livePreview` alebo `views.edit.root` projektu má prednosť.
 */
const withFrame = <T extends WithEditViews>(entity: T, props: LivePreviewFrameProps): T => {
  const admin = entity.admin ?? {}
  const components = admin.components ?? {}
  const views = components.views ?? {}
  const edit = views.edit ?? {}
  if (edit.root || edit.livePreview) return entity
  return {
    ...entity,
    admin: {
      ...admin,
      components: {
        ...components,
        views: {
          ...views,
          edit: {
            ...edit,
            livePreview: { Component: { path: `${RSC}#LivePreviewFrame`, clientProps: props } },
          },
        },
      },
    },
  }
}

/**
 * Zapne živý náhľad pre kolekcie a globaly z options: `admin.livePreview` z pomocníka
 * `livePreview()` (root config projektu má prednosť v jednotlivých kľúčoch) a rám kitu.
 */
export const withLivePreview = (config: Config, options?: AdminKitLivePreviewOptions): Config => {
  if (!options) return config
  const collections = new Set(options.collections ?? [])
  const globals = new Set(options.globals ?? [])
  const props: LivePreviewFrameProps = { labels: resolveLivePreviewLabels(options.labels) }
  const admin = config.admin ?? {}

  return {
    ...config,
    admin: { ...admin, livePreview: { ...livePreview(options), ...admin.livePreview } },
    collections: (config.collections ?? []).map((collection) =>
      collections.has(collection.slug) ? withFrame(collection, props) : collection,
    ),
    globals: (config.globals ?? []).map((global) =>
      globals.has(global.slug) ? withFrame(global, props) : global,
    ),
  }
}
