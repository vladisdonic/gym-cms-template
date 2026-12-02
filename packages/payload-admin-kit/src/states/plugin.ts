import type { CollectionConfig, Config, GlobalConfig } from 'payload'

import { mapDocControls } from '../shared/slots'
import { defaultStatesLabels } from './labels'
import type { AdminKitStatesOptions, DocStateKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/** Najviac notifikácií naraz. */
const TOAST_LIMIT = 3

type Slot = { path: string; clientProps: { kit: DocStateKitProps } }

/** Pridá `DocState` za `beforeDocumentControls` projektu; s `lockDocuments: false` nie. */
const withSlot = <T extends CollectionConfig | GlobalConfig>(
  entity: T,
  key: 'edit' | 'elements',
  slot: Slot,
): T =>
  entity.lockDocuments === false ? entity : mapDocControls(entity, key, (list) => [...list, slot])

/**
 * Stavy:
 * - `DocState` v `beforeDocumentControls` kolekcií a globalov — štítok „Offline“ a pruh
 *   zamknutého dokumentu,
 * - notifikácie Payloadu (Sonner) najviac 3 naraz; `admin.toast` projektu má prednosť.
 * Vzhľad dialógov, notifikácií a načítavania Payloadu je len CSS (`styles/states.css`);
 * `states: false` vypne len komponenty a limit, CSS ostáva.
 */
export const withStates = (config: Config, options: AdminKitStatesOptions | false = {}): Config => {
  if (options === false) return config
  const slot: Slot = {
    path: `${RSC}#DocState`,
    clientProps: { kit: { labels: { ...defaultStatesLabels, ...options.labels } } },
  }
  const admin = config.admin ?? {}
  return {
    ...config,
    admin: {
      ...admin,
      toast: { limit: TOAST_LIMIT, ...admin.toast },
      components: {
        ...admin.components,
        providers: [
          ...(admin.components?.providers ?? []),
          `${RSC}#RouteLoading`,
          `${RSC}#ModalExit`,
        ],
      },
    },
    collections: (config.collections ?? []).map((c) => withSlot(c, 'edit', slot)),
    globals: (config.globals ?? []).map((g) => withSlot(g, 'elements', slot)),
  }
}
