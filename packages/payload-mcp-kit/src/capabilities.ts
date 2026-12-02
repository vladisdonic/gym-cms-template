import type { MCPPluginConfig } from '@payloadcms/plugin-mcp'

import { toCamelCase } from './entities'

type EntityOptions = Pick<MCPPluginConfig, 'collections' | 'globals'>

const enabledOps = (enabled: unknown, all: string[]): Record<string, boolean> => {
  if (enabled === true) return Object.fromEntries(all.map((op) => [op, true]))
  if (!enabled || typeof enabled !== 'object') return {}
  return Object.fromEntries(
    Object.entries(enabled as Record<string, unknown>)
      .filter(([, on]) => on === true)
      .map(([op]) => [op, true]),
  )
}

/**
 * Dáta API kľúča so všetkými schopnosťami, ktoré server ponúka — kľúč vydaný cez OAuth
 * (spec 5.1, krok 7). Prístup ďalej obmedzuje rola používateľa.
 */
export const fullCapabilities = (
  entities: EntityOptions,
  toolNames: string[],
): Record<string, unknown> => ({
  ...Object.fromEntries(
    Object.entries(entities.collections ?? {}).map(([slug, c]) => [
      toCamelCase(slug),
      enabledOps(c?.enabled, ['find', 'create', 'update', 'delete']),
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(entities.globals ?? {}).map(([slug, g]) => [
      toCamelCase(slug),
      enabledOps(g?.enabled, ['find', 'update']),
    ]),
  ),
  'payload-mcp-tool': Object.fromEntries(toolNames.map((name) => [toCamelCase(name), true])),
})
