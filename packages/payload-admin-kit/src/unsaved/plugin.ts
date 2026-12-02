import type { Config } from 'payload'

import { isInternalSlug, mapDocControls } from '../shared/slots'
import { defaultUnsavedLabels } from './labels'
import type { AdminKitUnsavedOptions, UnsavedKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Lišta neuložených zmien a stav uloženia v hlavičke: oba komponenty na koniec
 * `beforeDocumentControls` každej kolekcie a globalu okrem interných `payload-*`. Lišta sa sama
 * skryje pri automatickom ukladaní a vo vnorenom dokumente; stav uloženia ukáže CSS len v hlavičke
 * kitu (`.doc-controls:has(.kit-doc-header)`), kde ho `order` zaradí za drobčeky a stav.
 */
export const withUnsaved = (
  config: Config,
  options: AdminKitUnsavedOptions | false = {},
): Config => {
  if (options === false) return config
  const kit: UnsavedKitProps = { labels: { ...defaultUnsavedLabels, ...options.labels } }
  const slots = [
    { path: `${RSC}#SaveState`, clientProps: { kit } },
    { path: `${RSC}#UnsavedBar`, clientProps: { kit } },
  ]
  return {
    ...config,
    collections: (config.collections ?? []).map((c) =>
      isInternalSlug(c.slug) ? c : mapDocControls(c, 'edit', (list) => [...list, ...slots]),
    ),
    globals: (config.globals ?? []).map((g) =>
      mapDocControls(g, 'elements', (list) => [...list, ...slots]),
    ),
  }
}
