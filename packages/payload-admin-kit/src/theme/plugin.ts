import type { Config } from 'payload'

import type { AdminKitOptions } from '../types'
import { themeCss } from './css'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Akcent a písmo nadpisov. Bez nich platia defaulty z tokens.css a config sa nemení.
 *
 * Provider namiesto `htmlProps` v layoute: options ostanú na jednom mieste
 * (`payload.config.ts`), platí to aj pre prihlásenie (providery obaľujú všetky stránky
 * adminu) a projekt nemusí layoutu podávať config. Provider je prvý, aby ho mali všetky ďalšie.
 */
export const withTheme = (
  config: Config,
  { accent, titleFont }: Pick<AdminKitOptions, 'accent' | 'titleFont'>,
): Config => {
  if (accent === undefined && titleFont === undefined) return config
  const css = themeCss({ accent, titleFont })
  const admin = config.admin ?? {}
  const components = admin.components ?? {}
  return {
    ...config,
    admin: {
      ...admin,
      components: {
        ...components,
        providers: [
          { path: `${RSC}#ThemeStyle`, serverProps: { css } },
          ...(components.providers ?? []),
        ],
      },
    },
  }
}
