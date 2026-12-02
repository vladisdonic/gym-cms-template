import type { MCPPluginConfig } from '@payloadcms/plugin-mcp'
import type { CollectionConfig, Config, GlobalConfig } from 'payload'

import type { McpKitOptions } from './types'

export type CollectionEntity = {
  slug: string
  title: string
  kind: 'content' | 'upload'
  description: string
  drafts: boolean
}

export type GlobalEntity = { slug: string; title: string; description: string; drafts: boolean }

export type Entities = { collections: CollectionEntity[]; globals: GlobalEntity[] }

/** Rovnaký prevod ako v pluginu (`utils/camelCase.ts`): podľa neho sa volajú skupiny v kľúči. */
export const toCamelCase = (str: string): string =>
  str
    .replace(/[-_\s]+(.)?/g, (_, chr: string | undefined) => (chr ? chr.toUpperCase() : ''))
    .replace(/^(.)/, (_, chr: string) => chr.toLowerCase())

/** Popisok z configu (`string`, `{ sk, en }`) → text. Funkcie sa pri štarte nedajú vyhodnotiť. */
export const labelText = (label: unknown): string => {
  if (typeof label === 'string') return label
  if (label && typeof label === 'object') {
    const byLang = label as Record<string, unknown>
    const value = byLang.sk ?? byLang.en ?? Object.values(byLang).find((v) => typeof v === 'string')
    return typeof value === 'string' ? value : ''
  }
  return ''
}

const describe = (
  title: string,
  adminDescription: unknown,
  drafts: boolean,
  override: string | undefined,
): string => {
  const base = override ?? [title, labelText(adminDescription)].filter(Boolean).join(' — ')
  return drafts
    ? `${base}. Má koncepty: obsah meň cez patch_fields alebo write_rich_text (bez \`draft\` zachovajú stav dokumentu, \`draft: false\` publikuje). Nový dokument vytvor s \`draft: true\`. Tento update bez \`_status: 'published'\` stiahne z webu publikovaný dokument, ktorý má rozpracovaný koncept.`
    : base
}

const hasDrafts = (entity: CollectionConfig | GlobalConfig): boolean => {
  const versions = entity.versions
  return Boolean(versions && typeof versions === 'object' && versions.drafts)
}

/** Kolekcie a globaly, ktoré balík sprístupní (spec 3.1). */
export const selectEntities = (config: Config, options: McpKitOptions): Entities => {
  const exclude = new Set<string>(options.exclude ?? [])
  const collections: CollectionEntity[] = []

  for (const collection of config.collections ?? []) {
    const { slug } = collection
    if (exclude.has(slug) || slug.startsWith('payload-') || collection.auth) continue
    const drafts = hasDrafts(collection)
    const title = labelText(collection.labels?.plural) || slug
    collections.push({
      slug,
      title,
      kind: collection.upload ? 'upload' : 'content',
      drafts,
      description: describe(
        title,
        collection.admin?.description,
        drafts,
        options.descriptions?.[slug as never],
      ),
    })
  }

  const globals: GlobalEntity[] = []
  for (const global of config.globals ?? []) {
    const { slug } = global
    if (exclude.has(slug)) continue
    const drafts = hasDrafts(global)
    const title = labelText(global.label) || slug
    globals.push({
      slug,
      title,
      drafts,
      description: describe(
        title,
        global.admin?.description,
        drafts,
        options.descriptions?.[slug as never],
      ),
    })
  }

  // Kľúč ukladá oprávnenia pod `toCamelCase(slug)` spoločne pre kolekcie aj globaly.
  const seen = new Map<string, string>()
  for (const slug of [...collections, ...globals].map((e) => e.slug)) {
    const key = toCamelCase(slug)
    const other = seen.get(key)
    if (other) {
      throw new Error(
        `[payload-mcp] Kolekcia/global „${slug}“ a „${other}“ majú v API kľúči rovnaké pole „${key}“.`,
      )
    }
    seen.set(key, slug)
  }

  return { collections, globals }
}

/** Voľby `collections` a `globals` pre `mcpPlugin`. Bez delete (spec 2). */
export const pluginEntities = (
  entities: Entities,
): Pick<MCPPluginConfig, 'collections' | 'globals'> => ({
  collections: Object.fromEntries(
    entities.collections.map((c) => [
      c.slug,
      {
        description: c.description,
        enabled:
          c.kind === 'upload'
            ? { find: true }
            : { find: true, create: true, update: true, delete: false },
      },
    ]),
  ),
  globals: Object.fromEntries(
    entities.globals.map((g) => [
      g.slug,
      { description: g.description, enabled: { find: true, update: true } },
    ]),
  ),
})
