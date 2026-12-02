import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Config } from 'payload'

import type { AdminKitDashboardOptions } from '../dashboard/types'
import type { AdminKitBrand } from '../types'
import { clearCounts } from './counts'
import { defaultNavLabels } from './labels'
import type { NavKitProps } from './Nav'
import type { AdminKitNavOptions } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Props navigácie z options pluginu (texty doplnené o slovenské defaulty). Adresa webu pre
 * „Zobraziť web“ je predvolene `dashboard.siteUrl`.
 */
export const navProps = (
  brand: AdminKitBrand,
  options: AdminKitNavOptions = {},
  dashboard: Pick<AdminKitDashboardOptions, 'siteUrl'> = {},
): NavKitProps => {
  const { labels, siteUrl, ...nav } = options
  const site = siteUrl === false ? undefined : (siteUrl ?? dashboard.siteUrl)
  return {
    brand,
    nav: site ? { ...nav, siteUrl: site } : nav,
    labels: { ...defaultNavLabels, ...labels },
  }
}

/**
 * Mení zmena počty v paneli? Vytvorenie áno; úprava len pri zmene stavu (`_status` — prístup
 * môže filtrovať koncepty) alebo koša (`deletedAt`). Bežná úprava a autosave konceptu cache
 * nechajú, inak by ju písanie v článku mazalo každú sekundu.
 */
const changesCounts = (
  operation: string,
  doc: Record<string, unknown> | undefined,
  previousDoc: Record<string, unknown> | undefined,
): boolean =>
  operation !== 'update' ||
  !previousDoc ||
  doc?._status !== previousDoc._status ||
  (doc?.deletedAt ?? null) !== (previousDoc.deletedAt ?? null)

const clearCountsAfterChange: CollectionAfterChangeHook = ({ doc, previousDoc, operation }) => {
  if (changesCounts(operation, doc, previousDoc)) clearCounts()
  return doc
}

const clearCountsAfterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  clearCounts()
  return doc
}

/**
 * Nastaví `admin.components.Nav` na Nav kitu (vlastný Nav projektu má prednosť) a kolekciám
 * pridá hooky, ktoré po zmene alebo zmazaní záznamu vymažú cache počtov v paneli.
 */
export const withNav = (config: Config, props: NavKitProps): Config => {
  const admin = config.admin ?? {}
  const components = admin.components ?? {}

  return {
    ...config,
    collections: (config.collections ?? []).map((collection) => ({
      ...collection,
      hooks: {
        ...collection.hooks,
        afterChange: [...(collection.hooks?.afterChange ?? []), clearCountsAfterChange],
        afterDelete: [...(collection.hooks?.afterDelete ?? []), clearCountsAfterDelete],
      },
    })),
    admin: {
      ...admin,
      components: {
        ...components,
        Nav: components.Nav ?? { path: `${RSC}#Nav`, serverProps: { kit: props } },
      },
    },
  }
}
