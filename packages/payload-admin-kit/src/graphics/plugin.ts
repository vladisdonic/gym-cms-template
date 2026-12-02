import type { Config } from 'payload'

import type { AdminKitGraphicsProps } from '../types'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Doplní `admin.components.graphics.Logo/Icon`. Grafika, ktorú projekt nastavil sám,
 * má prednosť; ostatný config ostáva bez zmeny.
 */
export const withGraphics = (config: Config, props: AdminKitGraphicsProps): Config => {
  const admin = config.admin ?? {}
  const components = admin.components ?? {}
  const graphics = components.graphics ?? {}

  return {
    ...config,
    admin: {
      ...admin,
      components: {
        ...components,
        graphics: {
          ...graphics,
          Logo: graphics.Logo ?? { path: `${RSC}#Logo`, serverProps: props },
          Icon: graphics.Icon ?? { path: `${RSC}#Icon`, serverProps: props },
        },
      },
    },
  }
}
