import type { CollectionConfig, Config, Field, UIField } from 'payload'

import { hasAuthor } from '../author/model'
import { PANEL_FIELD, editLabels, writingUrl } from '../edit/plugin'
import type { AdminKitEditOptions } from '../edit/types'
import { defaultVersionsLabels } from '../versions/labels'
import type { AdminKitVersionsOptions } from '../versions/types'
import { defaultUsageLabels } from '../usage/labels'
import type { AdminKitUsageOptions } from '../usage/types'
import { defaultPanelLabels } from './labels'
import { panelTabs, sidebarLayout, tabClass } from './model'
import type {
  AdminKitPanelLabels,
  AdminKitPanelOptions,
  AdminKitPanelSeoOptions,
  DocPanelKitProps,
  SerpKitProps,
} from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/** Názov `ui` poľa s náhľadom v Googli (v DB ani v typoch nie je). */
export const SERP_FIELD = 'kitSerpPreview'

const addClass = (field: Field, className: string): Field => {
  const admin = (field.admin ?? {}) as { className?: string }
  const classes = new Set([...(admin.className ?? '').split(/\s+/).filter(Boolean), className])
  return { ...field, admin: { ...field.admin, className: [...classes].join(' ') } } as Field
}

const hasVersions = (collection: CollectionConfig) => Boolean(collection.versions)

/** Pole náhľadu v Googli za poliami SEO (rovnaká záložka; pri novom zázname bez záložiek). */
const serpField = (
  collection: CollectionConfig,
  seo: AdminKitPanelSeoOptions,
  labels: AdminKitPanelLabels,
  edit: AdminKitEditOptions,
  domain: string | undefined,
): UIField => {
  const own = seo.collections?.[collection.slug] ?? {}
  const url = writingUrl(collection, edit.writing?.[collection.slug] ?? true)
  const kit: SerpKitProps = {
    className: tabClass('seo'),
    title: seo.title ?? 'seo.title',
    description: seo.description ?? 'seo.description',
    name: own.name ?? [collection.admin?.useAsTitle ?? 'title'],
    fallbacks: own.description ?? [],
    ...(seo.site ? { site: seo.site } : {}),
    ...(seo.placeholder ? { placeholder: seo.placeholder } : {}),
    ...(domain ? { domain } : {}),
    ...(url ? { slug: url.slug, ...(url.prefix ? { prefix: url.prefix } : {}) } : {}),
    labels: {
      serp: labels.serp,
      serpOk: labels.serpOk,
      serpTitleLong: labels.serpTitleLong,
      serpTitleShort: labels.serpTitleShort,
      serpDescriptionLong: labels.serpDescriptionLong,
      serpDescriptionShort: labels.serpDescriptionShort,
    },
  }
  return {
    name: SERP_FIELD,
    type: 'ui',
    admin: {
      position: 'sidebar',
      disableListColumn: true,
      components: { Field: { path: `${RSC}#SerpPreview`, clientProps: { kit } } },
    },
  }
}

/**
 * Panel dokumentu so záložkami Stránka / SEO / Verzie (balík 4, R1). Nahradí komponent
 * poľa panela z `edit.panel` (`DocumentPanel` → `DocPanel`), poliam bočného panela pridá
 * triedu záložky (CSS skryje polia neaktívnej záložky; ostávajú vo formulári → autosave,
 * validácia) a za polia SEO vloží náhľad v Googli. Schéma DB sa nemení (`admin.*`, `ui` polia).
 */
export const withPanel = (
  config: Config,
  options: AdminKitPanelOptions = {},
  edit: AdminKitEditOptions = {},
  versions: AdminKitVersionsOptions | false = {},
  domain?: string,
  usage?: AdminKitUsageOptions,
): Config => {
  const usageLabels = { ...defaultUsageLabels, ...usage?.labels }
  const labels = { ...defaultPanelLabels, ...options.labels }
  const versionLabels = {
    ...defaultVersionsLabels,
    ...(versions ? versions.labels : {}),
  }
  const timeZone = versions ? versions.timeZone : undefined
  const showVersions = options.versions !== false
  const seo = options.seo

  return {
    ...config,
    collections: (config.collections ?? []).map((collection) => {
      const index = collection.fields.findIndex(
        (field) => 'name' in field && field.name === PANEL_FIELD,
      )
      if (index < 0) return collection
      const { paths, byIndex } = sidebarLayout(collection.fields, seo?.fields)
      const seoIndexes = [...byIndex].filter(([, tab]) => tab === 'seo').map(([i]) => i)
      const lastSeo = seoIndexes.length ? Math.max(...seoIndexes) : -1
      const kit: DocPanelKitProps = {
        tabs: panelTabs({
          seo: lastSeo >= 0,
          versions: showVersions && hasVersions(collection),
        }),
        paths,
        ...(timeZone ? { timeZone } : {}),
        labels,
        edit: editLabels(edit),
        versionLabels,
        ...(usage?.collections.includes(collection.slug) ? { usage: { labels: usageLabels } } : {}),
        ...(hasAuthor(collection.fields) ? { author: true as const } : {}),
      }
      return {
        ...collection,
        fields: collection.fields.flatMap((field, i): Field[] => {
          if (i === index) {
            return [
              {
                ...field,
                admin: {
                  ...field.admin,
                  components: { Field: { path: `${RSC}#DocPanel`, clientProps: { kit } } },
                },
              } as Field,
            ]
          }
          const tab = byIndex.get(i)
          const out = tab ? addClass(field, tabClass(tab)) : field
          return i === lastSeo && seo
            ? [out, serpField(collection, seo, labels, edit, domain)]
            : [out]
        }),
      }
    }),
  }
}
