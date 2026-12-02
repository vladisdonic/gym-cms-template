/**
 * `@gym-cms/admin-kit` — spoločný vzhľad a UX adminu Payload 3 („obsah ako
 * dokument“, design/cms-admin-design).
 *
 * Použitie v `payload.config.ts`:
 *   plugins: [adminKit({ brand: { name, domain, icon } })]
 * a v `src/app/(payload)/layout.tsx`:
 *   import '@gym-cms/admin-kit/styles.css'
 *
 * Fázy A1+ sem pridávajú len jeden registračný riadok.
 */
import type { Config, Plugin } from 'payload'

import { withAuthors } from './author/plugin'
import { resolveBrand } from './brand'
import { withCommand } from './command/plugin'
import { dashboardProps, withDashboard } from './dashboard/plugin'
import { withDocHeader } from './doc-header/plugin'
import { withEdit } from './edit/plugin'
import { withEmpty } from './empty/plugin'
import { withFieldFocus } from './field-focus/plugin'
import { withFields } from './fields/plugin'
import { withGraphics } from './graphics/plugin'
import { resolveLabels } from './labels'
import { withList } from './list/plugin'
import { withLogin } from './login/plugin'
import { withMedia } from './media/plugin'
import { withLivePreview } from './live-preview/plugin'
import { navProps, withNav } from './nav/plugin'
import { withPanel } from './panel/plugin'
import { withUsage } from './usage/plugin'
import { withPublish } from './publish/plugin'
import { withShortcuts } from './shortcuts/plugin'
import { withStates } from './states/plugin'
import { withTheme } from './theme/plugin'
import { withVersions } from './versions/plugin'
import { withWarmup } from './warmup/plugin'
import { withUnsaved } from './unsaved/plugin'
import type { AdminKitOptions } from './types'

export { defaultLabels } from './labels'
export type * from './types'
export * from './cells/config'
export * from './fields/config'
export * from './edit/config'
export * from './record/config'
export * from './relation/config'
export * from './position/config'
export * from './author/config'

export const adminKit =
  (options: AdminKitOptions): Plugin =>
  (incoming: Config): Config => {
    const labels = resolveLabels(options.labels)
    const brand = resolveBrand(options.brand)
    let config = incoming
    config = withTheme(config, options)
    config = withGraphics(config, { brand, labels })
    config = withLogin(config, { brand, labels }, options.login)
    config = withNav(config, navProps(brand, options.nav, options.dashboard))
    config = withDashboard(config, dashboardProps(options.dashboard, options.nav))
    config = withEdit(config, options.edit, brand.domain)
    config = withDocHeader(
      config,
      options.docHeader,
      brand,
      Object.keys(options.edit?.writing ?? {}),
    )
    config = withPublish(config, options.publish, brand.domain)
    config = withVersions(config, options.versions)
    config = withPanel(
      config,
      options.panel,
      options.edit,
      options.versions,
      brand.domain,
      options.usage,
    )
    config = withUsage(config, options.usage)
    config = withAuthors(config)
    config = withCommand(config, options)
    config = withShortcuts(config, options)
    config = withLivePreview(config, options.livePreview)
    config = withFieldFocus(config, options)
    config = withFields(config, { brand, fields: options.fields })
    config = withList(config, options.list)
    config = withMedia(config, options.media)
    config = withStates(config, options.states)
    config = withWarmup(config, options.warmup)
    config = withUnsaved(config, options.unsaved)
    config = withEmpty(config, options.empty)
    return config
  }
