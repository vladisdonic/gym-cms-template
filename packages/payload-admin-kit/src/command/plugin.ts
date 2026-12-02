import type { Config } from 'payload'

import { resolveBrand } from '../brand'
import type { AdminKitDashboardOptions } from '../dashboard/types'
import type { AdminKitNavOptions } from '../nav/types'
import { shortcutsProps } from '../shortcuts/plugin'
import type { AdminKitOptions } from '../types'
import type { CommandKitProps } from './CommandPalette'
import { defaultCommandLabels } from './labels'
import type { AdminKitCommandOptions } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Props palety z options pluginu. Akcie predvolene z rýchlych akcií prehľadu, ikony
 * z `nav.icons`, odkaz na prehľad s textom z bočného panela.
 */
export const commandProps = (
  options: AdminKitCommandOptions = {},
  dashboard: AdminKitDashboardOptions = {},
  nav: AdminKitNavOptions = {},
  domain?: string,
  shortcuts?: { goTo: Record<string, string> },
): CommandKitProps => {
  const { labels, collections, actions, limit, debounce, newLabels } = options
  // Web pre príkaz „Otvoriť web“: rovnaká adresa ako „Zobraziť web“ v bočnom paneli.
  const siteUrl = nav.siteUrl === false ? undefined : (nav.siteUrl ?? dashboard.siteUrl)
  return {
    ...(collections ? { collections } : {}),
    ...(siteUrl ? { site: { url: siteUrl, ...(domain ? { domain } : {}) } } : {}),
    ...(shortcuts ? { shortcuts } : {}),
    ...(newLabels ? { newLabels } : {}),
    actions: actions ?? dashboard.quickActions ?? [],
    limit: limit ?? 5,
    debounce: debounce ?? 200,
    icons: nav.icons ?? {},
    labels: {
      ...defaultCommandLabels,
      ...(nav.labels?.home ? { home: nav.labels.home } : {}),
      ...labels,
    },
  }
}

/**
 * Pridá paletu príkazov do `admin.components.providers` (za providery projektu, aby mala
 * ich kontext). `command: false` v options = bez palety.
 */
export const withCommand = (
  config: Config,
  options: Pick<AdminKitOptions, 'command' | 'dashboard' | 'nav'> &
    Partial<Pick<AdminKitOptions, 'shortcuts'>> &
    Partial<Pick<AdminKitOptions, 'brand'>>,
): Config => {
  if (options.command === false) return config
  const domain = options.brand ? resolveBrand(options.brand).domain : undefined
  // Skratky (10.10): príkaz „Klávesové skratky“ a G-skoky pri položkách (mapa už overená).
  const goTo = shortcutsProps(options)?.goTo
  const shortcuts = goTo ? { goTo } : undefined
  const props = commandProps(options.command, options.dashboard, options.nav, domain, shortcuts)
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
          { path: `${RSC}#CommandPalette`, clientProps: { kit: props } },
        ],
      },
    },
  }
}
