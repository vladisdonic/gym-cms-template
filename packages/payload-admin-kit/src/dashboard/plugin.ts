import type { Config } from 'payload'

import type { AdminKitNavOptions } from '../nav/types'
import type { DashboardKitProps } from './Dashboard'
import { defaultDashboardLabels } from './labels'
import { revalidateRecentGlobals } from './recentGlobals'
import type { AdminKitDashboardOptions } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/** Props prehľadu z options pluginu (texty s defaultmi, ikony z `nav.icons`). */
export const dashboardProps = (
  options: AdminKitDashboardOptions = {},
  nav: AdminKitNavOptions = {},
): DashboardKitProps => {
  const { labels, ...dashboard } = options
  return {
    dashboard,
    labels: { ...defaultDashboardLabels, ...labels },
    icons: nav.icons ?? {},
    search: nav.search === true,
  }
}

/**
 * Nastaví `admin.components.views.dashboard` na prehľad kitu. Vlastný prehľad projektu
 * má prednosť. Widgety pridá do `admin.dependencies`, inak by ich `generate:importmap`
 * nenašiel (cesty sú len v `serverProps`).
 */
export const withDashboard = (config: Config, props: DashboardKitProps): Config => {
  const admin = config.admin ?? {}
  const components = admin.components ?? {}
  const views = components.views ?? {}
  const widgets = props.dashboard.widgets ?? []
  const recent = props.dashboard.recent
  const recentGlobals = new Set(recent === false ? [] : (recent?.globals ?? []))

  return {
    ...config,
    // Uloženie globalu z karty „Naposledy upravené“ vymaže cache jeho dátumu (recentGlobals.ts).
    globals: (config.globals ?? []).map((global) =>
      recentGlobals.has(global.slug)
        ? {
            ...global,
            hooks: {
              ...global.hooks,
              afterChange: [...(global.hooks?.afterChange ?? []), revalidateRecentGlobals],
            },
          }
        : global,
    ),
    admin: {
      ...admin,
      dependencies: {
        ...admin.dependencies,
        ...Object.fromEntries(
          widgets.map((widget, i) => [
            `kit-dashboard-widget-${i}`,
            { type: 'component' as const, path: widget.path },
          ]),
        ),
      },
      components: {
        ...components,
        views: {
          ...views,
          dashboard: views.dashboard ?? {
            Component: { path: `${RSC}#Dashboard`, serverProps: { kit: props } },
          },
        },
      },
    },
  }
}
