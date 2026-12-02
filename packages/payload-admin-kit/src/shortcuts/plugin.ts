import type { Config } from 'payload'

import { defaultCommandLabels } from '../command/labels'
import { newLabelsFrom } from '../command/model'
import type { AdminKitOptions } from '../types'
import { defaultShortcutsLabels } from './labels'
import { GO_HOME, goToErrors } from './model'
import type { ShortcutsKitProps } from './ShortcutsProvider'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Props providera skratiek z options pluginu; `null` = skratky vypnuté. Mapu skokov overí
 * (chyba zastaví štart) a písmená zjednotí na malé — paleta ju preberá odtiaľto.
 */
export const shortcutsProps = (
  options: Pick<AdminKitOptions, 'shortcuts' | 'nav'> &
    Partial<Pick<AdminKitOptions, 'command' | 'dashboard'>>,
): ShortcutsKitProps | null => {
  if (options.shortcuts === false) return null
  const raw = options.shortcuts?.goTo ?? {}
  const errors = goToErrors(raw)
  if (errors.length) throw new Error(`adminKit: ${errors.join('; ')}`)
  const command = options.command === false ? undefined : options.command
  return {
    goTo: Object.fromEntries(Object.entries(raw).map(([slug, key]) => [slug, key.toLowerCase()])),
    home: options.nav?.labels?.home ?? defaultCommandLabels.home,
    // Rovnaký text „Nový …“ ako v palete (rýchle akcie + command.newLabels).
    newLabels: newLabelsFrom(
      command?.actions ?? options.dashboard?.quickActions ?? [],
      command?.newLabels,
    ),
    labels: { ...defaultShortcutsLabels, ...options.shortcuts?.labels },
  }
}

/**
 * Pridá klávesové skratky do `admin.components.providers` (za paletu príkazov).
 * `shortcuts: false` v options = bez skratiek (paleta ostáva).
 */
export const withShortcuts = (
  config: Config,
  options: Pick<AdminKitOptions, 'shortcuts' | 'nav'> &
    Partial<Pick<AdminKitOptions, 'command' | 'dashboard'>>,
): Config => {
  const props = shortcutsProps(options)
  if (!props) return config
  // Preklep v slugu (`trainer`) by inak skratku potichu vynechal.
  const known = new Set([
    GO_HOME,
    ...(config.collections ?? []).map((c) => c.slug),
    ...(config.globals ?? []).map((g) => g.slug),
  ])
  const unknown = Object.keys(props.goTo).filter((slug) => !known.has(slug))
  if (unknown.length) {
    throw new Error(
      `adminKit: shortcuts.goTo pozná len kolekcie a globaly, nie ${unknown.join(', ')}`,
    )
  }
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
          { path: `${RSC}#ShortcutsProvider`, clientProps: { kit: props } },
        ],
      },
    },
  }
}
