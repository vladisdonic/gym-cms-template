import type { MCPAccessSettings, MCPPluginConfig } from '@payloadcms/plugin-mcp'
import type { PayloadRequest } from 'payload'

import { toCamelCase } from './entities'

/** Kľúč v `req.context`, pod ktorým je dokument API kľúča aktuálnej požiadavky. */
const KEY_CONTEXT = 'payloadMcpKey'

export type Operation = 'find' | 'update'

/**
 * Plugin pošle oprávnenia kľúča len svojim nástrojom; vlastné nástroje dostanú len `req`.
 * Toto `overrideAuth` ich odloží do `req.context`, aby vlastné nástroje rešpektovali checkboxy
 * kolekcie/globalu v kľúči (napr. kľúč bez úpravy cenníka nezmení cenník ani cez patch_fields).
 */
export const rememberKey: NonNullable<MCPPluginConfig['overrideAuth']> = async (
  req,
  getDefault,
) => {
  const settings = await getDefault()
  req.context = { ...req.context, [KEY_CONTEXT]: settings }
  return settings
}

/** Smie kľúč požiadavky operáciu nad kolekciou/globalom? Bez kľúča v kontexte nie. */
export const keyAllows = (req: PayloadRequest, slug: string, op: Operation): boolean => {
  const settings = req.context?.[KEY_CONTEXT] as MCPAccessSettings | undefined
  const group = (settings as Record<string, unknown> | undefined)?.[toCamelCase(slug)]
  return Boolean(group && typeof group === 'object' && (group as Record<string, unknown>)[op])
}

/** Text chyby pre AI, keď kľúč operáciu nepovoľuje. */
export const notAllowed = (slug: string, op: Operation): string =>
  `tento prístup nemá oprávnenie „${op}“ pre „${slug}“. Vlastník ho zapne v administrácii (Prístupy pre AI).`
