import type { CollectionConfig, Config, Field, SelectField } from 'payload'

import { statusCell } from '../cells/config'
import { defaultStatusLabels } from '../cells/labels'
import type { StatusLabels } from '../cells/types'
import { defaultListLabels } from './labels'
import { patchEndpoint } from './patch'
import { editableCellFields, findTopLevelField, topLevelFieldNames } from './peekFields'
import type { PatchAllowlist } from './patch'
import { reorderEndpoint, type ReorderAllowlist } from './reorder'
import type { AdminKitListOptions, ListKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

const hasDrafts = (collection: CollectionConfig) =>
  typeof collection.versions === 'object' && Boolean(collection.versions?.drafts)

const hasField = (fields: Field[], name: string) =>
  fields.some((field) => 'name' in field && field.name === name)

/**
 * Doplnok poľa `_status` len s bunkou stavu. Payload pridá `_status` kolekciám s draftmi až
 * pri sanitizácii a s rovnomenným poľom z configu ho zlúči (`mergeBaseFields`: jeho hodnoty +
 * naše). Preto tu nie sú `options` (zlúčené polia by sa zdvojili), `defaultValue` ani `index` —
 * prídu od Payloadu, schéma sa nemení. `validate` vracia `true` ako pôvodné pole (Payload ho
 * nesanitizuje, teda ani nevaliduje); bez neho by sanitizácia doplnila validáciu s prázdnymi
 * options a publikovanie by zlyhalo. Popisok je rovnaký ako Payloadov.
 */
export const statusOverride = (labels: StatusLabels): SelectField => ({
  name: '_status',
  type: 'select',
  label: ({ t }) => (t as (key: string) => string)('version:status'),
  options: [],
  validate: () => true,
  admin: { components: { Cell: statusCell({ labels }) } },
})

/**
 * Zoznamy: štítok stavu v stĺpci Stav kolekcií s draftmi a vlastný List view s galériou
 * pre kolekcie v `gallery` alebo `workspace` (pracovná plocha 10.13). Vlastný List view projektu
 * má prednosť.
 */
export const withList = (config: Config, options: AdminKitListOptions = {}): Config => {
  const statusLabels = { ...defaultStatusLabels, ...options.statusLabels }
  const labels = { ...defaultListLabels, ...options.labels }
  const gallery = options.gallery ?? {}
  const workspace = options.workspace ?? {}
  // Čo smie endpoint rýchlych zápisov meniť: bunky `editable`, peek a hromadná kategória.
  const allowlist: PatchAllowlist = {}
  // Ručné poradie ťahaním: kolekcia → číselné pole poradia.
  const reorderAllowlist: ReorderAllowlist = {}

  const collections = config.collections?.map((collection) => {
    let next = collection
    if (options.status !== false && hasDrafts(next) && !hasField(next.fields, '_status')) {
      next = { ...next, fields: [...next.fields, statusOverride(statusLabels)] }
    }
    const galleryOptions = gallery[next.slug]
    const workspaceOptions = workspace[next.slug]
    const allowed = new Set([
      ...editableCellFields(next.fields),
      ...(workspaceOptions?.peek ?? []),
      ...(workspaceOptions?.bulk?.category ? [workspaceOptions.bulk.category] : []),
    ])
    if (allowed.size > 0) allowlist[next.slug] = [...allowed]
    const reorderField = workspaceOptions?.reorder
    if (reorderField) {
      const field = findTopLevelField(next.fields, reorderField)
      if (!field || field.type !== 'number') {
        throw new Error(
          `list.workspace.${next.slug}.reorder: pole „${reorderField}“ musí byť číselné pole najvyššej úrovne`,
        )
      }
      reorderAllowlist[next.slug] = reorderField
      // Ťahať sa dá, len keď sú všetky záznamy na jednej strane.
      if (!next.admin?.pagination?.defaultLimit) {
        next = {
          ...next,
          admin: { ...next.admin, pagination: { ...next.admin?.pagination, defaultLimit: 100 } },
        }
      }
    }
    // Neznáme pole peeku je chyba configu → hneď pri štarte, nie až v zozname.
    const known = new Set(topLevelFieldNames(next.fields))
    for (const name of [
      ...(workspaceOptions?.peek ?? []),
      ...(workspaceOptions?.bulk?.category ? [workspaceOptions.bulk.category] : []),
    ]) {
      if (!known.has(name)) {
        throw new Error(`list.workspace.${next.slug}.peek: pole „${name}“ nie je v kolekcii`)
      }
    }
    const views = next.admin?.components?.views
    if ((galleryOptions || workspaceOptions) && !views?.list?.Component) {
      const kit: ListKitProps = {
        ...(galleryOptions ? { gallery: galleryOptions } : {}),
        workspace: workspaceOptions ?? {},
        ...(options.timeZone ? { timeZone: options.timeZone } : {}),
        labels,
        statusLabels,
      }
      next = {
        ...next,
        admin: {
          ...next.admin,
          components: {
            ...next.admin?.components,
            views: {
              ...views,
              list: {
                ...views?.list,
                Component: { path: `${RSC}#ListView`, serverProps: { kit } },
              },
            },
          },
        },
      }
    }
    return next
  })

  // Rýchle zápisy zo zoznamu (bunky, peek, hromadné akcie) — `list/patch.ts` — a texty
  // editorov v bunkách pre celý admin.
  const admin = config.admin ?? {}
  return {
    ...config,
    ...(collections ? { collections } : {}),
    endpoints: [
      ...(config.endpoints ?? []),
      patchEndpoint(allowlist),
      reorderEndpoint(reorderAllowlist, options.reorder),
    ],
    admin: {
      ...admin,
      components: {
        ...admin.components,
        providers: [
          ...(admin.components?.providers ?? []),
          { path: `${RSC}#EditLabelsProvider`, clientProps: { labels: options.editLabels ?? {} } },
        ],
      },
    },
  }
}
