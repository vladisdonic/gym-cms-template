import type { CollectionConfig, Config, Field, GlobalConfig, UIField } from 'payload'

import { mapDocControls } from '../shared/slots'
import type { AdminKitBrand } from '../types'
import { defaultDocHeaderLabels } from './labels'
import { HEADING_FIELD, hasDocHeader } from './model'
import type { AdminKitDocHeaderOptions, DocHeaderKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

type Slot = { path: string; clientProps: { kit: DocHeaderKitProps } }

/** Pri nahrávaní (médiá) je nad poľami karta súboru → nadpis len pre čítačky. */
const headingField = (srOnly: boolean): UIField => ({
  name: HEADING_FIELD,
  type: 'ui',
  admin: {
    disableListColumn: true,
    components: { Field: { path: `${RSC}#DocHeading`, clientProps: { kit: { srOnly } } } },
  },
})

const inSidebar = (field: Field) =>
  (field.admin as { position?: string } | undefined)?.position === 'sidebar'

/** Nadpis je prvé pole hlavného stĺpca; polia bočného panela na začiatku (panel kitu) ostanú pred ním. */
const withHeading = (fields: Field[], srOnly: boolean): Field[] => {
  const at = fields.findIndex((field) => !inSidebar(field))
  const i = at === -1 ? fields.length : at
  return [...fields.slice(0, i), headingField(srOnly), ...fields.slice(i)]
}

/**
 * `DocHeader` na začiatok `beforeDocumentControls`, nadpis s popisom ako prvé pole (ak `heading`)
 * a bez karty API (`hideAPIURL`, ak ju projekt nenastavil).
 */
const withSlot = <T extends CollectionConfig | GlobalConfig>(
  entity: T,
  key: 'edit' | 'elements',
  slot: Slot,
  heading: { srOnly: boolean } | false,
): T => {
  const out = mapDocControls(entity, key, (list) => [slot, ...list])
  return {
    ...out,
    fields: heading ? withHeading(out.fields, heading.srOnly) : out.fields,
    admin: { ...out.admin, hideAPIURL: out.admin?.hideAPIURL ?? true },
  }
}

/**
 * Jednoriadková hlavička dokumentu (konzistencia D2, globaly D1): drobčeky so značkou naľavo od stavu
 * a tlačidiel Payloadu, bez hlavičky Payloadu a bez karty API. Len kolekcie, ktoré sú
 * v configu pri behu kitu (pluginy pridané neskôr, napr. MCP kľúče, ostávajú Payloadu);
 * kolekcie s prihlasovaním (používatelia, Účet) tiež nie — ich polia hesla sú nad poľami.
 */
export const withDocHeader = (
  config: Config,
  options: AdminKitDocHeaderOptions | false = {},
  brand: AdminKitBrand,
  /** Kolekcie s režimom písania — titulok má `DocTitle`, nadpis kitu nedostanú. */
  writing: readonly string[] = [],
): Config => {
  if (options === false) return config
  const slot: Slot = {
    path: `${RSC}#DocHeader`,
    clientProps: { kit: { labels: { ...defaultDocHeaderLabels, ...options.labels }, brand } },
  }
  return {
    ...config,
    collections: (config.collections ?? []).map((c) =>
      hasDocHeader(c.slug, options.exclude) && !c.auth
        ? withSlot(c, 'edit', slot, !writing.includes(c.slug) && { srOnly: Boolean(c.upload) })
        : c,
    ),
    globals: (config.globals ?? []).map((g) =>
      hasDocHeader(g.slug, options.exclude) ? withSlot(g, 'elements', slot, { srOnly: false }) : g,
    ),
  }
}
