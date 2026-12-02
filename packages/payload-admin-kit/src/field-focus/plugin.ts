import type { Config } from 'payload'

import type { AdminKitOptions } from '../types'
import { defaultFieldFocusLabels } from './labels'
import type { AdminKitFieldFocusOptions, FieldFocusKitProps } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

export const fieldFocusProps = (options: AdminKitFieldFocusOptions = {}): FieldFocusKitProps => ({
  labels: { ...defaultFieldFocusLabels, ...options.labels },
})

/**
 * Pridá provider „klik v náhľade otvorí pole“ do `admin.components.providers` (za providery
 * projektu). Zapne sa spolu so živým náhľadom kitu (`livePreview`); `fieldFocus: false` = bez
 * providera.
 */
export const withFieldFocus = (
  config: Config,
  options: Pick<AdminKitOptions, 'fieldFocus' | 'livePreview'>,
): Config => {
  if (!options.livePreview || options.fieldFocus === false) return config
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
          {
            path: `${RSC}#FieldFocusProvider`,
            clientProps: { kit: fieldFocusProps(options.fieldFocus) },
          },
        ],
      },
    },
  }
}
