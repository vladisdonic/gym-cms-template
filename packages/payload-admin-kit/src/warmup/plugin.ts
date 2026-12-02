import type { Config } from 'payload'

import { idleMsOf } from './model'
import type { AdminKitWarmupOptions, DbWarmupKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Zahriatie databázy pri návrate editora (`DbWarmup`) — pre DB, ktoré pri nečinnosti uspávajú
 * compute (Neon Free). Predvolene vypnuté; `warmup: true` alebo `{ idleMinutes }` zapne.
 */
export const withWarmup = (
  config: Config,
  options: AdminKitWarmupOptions | boolean | undefined,
): Config => {
  if (!options) return config
  const kit: DbWarmupKitProps = { idleMs: idleMsOf(options) }
  const admin = config.admin ?? {}
  const components = admin.components ?? {}
  return {
    ...config,
    admin: {
      ...admin,
      components: {
        ...components,
        providers: [
          ...(components.providers ?? []),
          { path: `${RSC}#DbWarmup`, clientProps: { kit } },
        ],
      },
    },
  }
}
