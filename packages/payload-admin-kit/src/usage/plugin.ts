import type {
  Block,
  CollectionSlug,
  Config,
  Endpoint,
  Field,
  GlobalSlug,
  PayloadRequest,
} from 'payload'
import { formatAdminURL } from 'payload/shared'

import {
  labelText,
  plainPath,
  refersTo,
  walkFields,
  type UsageContext,
  type UsageMatch,
} from './model'
import type { AdminKitUsageOptions, UsageGroup, UsageItem, UsageResponse } from './types'

/** Kolekcia alebo globál, v ktorom sa hľadá (zachytené z configu pred sanitizáciou). */
export type UsageSource = {
  kind: 'collection' | 'global'
  slug: string
  fields: Field[]
  /** Má koncepty → počíta sa len verzia na webe (`_status: published`). */
  drafts: boolean
  useAsTitle?: string
  /** Názov kolekcie (množné číslo) alebo globálu. */
  label: string
}

export type UsageHit = { source: UsageSource; doc: Record<string, unknown>; matches: UsageMatch[] }

const PAGE = 100

const hasDrafts = (versions: unknown) =>
  Boolean(versions && typeof versions === 'object' && (versions as { drafts?: unknown }).drafts)

export const usageSources = (config: Config): UsageSource[] => [
  ...(config.collections ?? [])
    .filter((c) => !c.slug.startsWith('payload-'))
    .map((c): UsageSource => ({
      kind: 'collection',
      slug: c.slug,
      fields: c.fields,
      drafts: hasDrafts(c.versions),
      ...(c.admin?.useAsTitle ? { useAsTitle: c.admin.useAsTitle } : {}),
      label: labelText(c.labels?.plural, c.slug),
    })),
  ...(config.globals ?? []).map((g): UsageSource => ({
    kind: 'global',
    slug: g.slug,
    fields: g.fields,
    drafts: hasDrafts(g.versions),
    label: labelText(g.label, g.slug),
  })),
]

/**
 * Riadky odpovede z nálezov: dokument / globál po jednom riadku (miesta bez duplicít),
 * kolekcie zo `group` zlúčené do riadku s počtom a odkazom na filtrovaný zoznam.
 */
export const usageItems = (
  hits: UsageHit[],
  { adminRoute, group = [], id }: { adminRoute: string; group?: UsageGroup[]; id: string },
): UsageResponse => {
  const groups = new Map<string, string | undefined>(
    group.map((g) => (typeof g === 'string' ? [g, undefined] : [g.collection, g.label])),
  )
  const items: UsageItem[] = []
  const grouped = new Map<string, UsageHit[]>()
  for (const hit of hits) {
    const { source, doc, matches } = hit
    if (source.kind === 'collection' && groups.has(source.slug)) {
      grouped.set(source.slug, [...(grouped.get(source.slug) ?? []), hit])
      continue
    }
    const where = [...new Set(matches.map((m) => m.where).filter(Boolean))]
    if (source.kind === 'global') {
      items.push({
        kind: 'global',
        title: source.label,
        where,
        href: formatAdminURL({ adminRoute, path: `/globals/${source.slug}` }),
      })
      continue
    }
    const title = source.useAsTitle ? doc[source.useAsTitle] : undefined
    items.push({
      kind: 'doc',
      title: typeof title === 'string' && title.trim() ? title : `#${String(doc.id)}`,
      where,
      href: formatAdminURL({
        adminRoute,
        path: `/collections/${source.slug}/${encodeURIComponent(String(doc.id))}`,
      }),
    })
  }
  for (const [slug, list] of grouped) {
    const source = list[0]!.source
    const path = plainPath(list.flatMap((hit) => hit.matches.map((m) => m.path)))
    const query = path
      ? `?${encodeURIComponent(`where[${path}][equals]`)}=${encodeURIComponent(id)}`
      : ''
    items.push({
      kind: 'group',
      title: groups.get(slug) ?? source.label,
      where: [],
      href: `${formatAdminURL({ adminRoute, path: `/collections/${slug}` })}${query}`,
      count: list.length,
    })
  }
  const total = items.reduce((sum, item) => sum + (item.count ?? 1), 0)
  return { total, items }
}

const json = (body: unknown, status = 200) => Response.json(body, { status })

/** Všetky dokumenty kolekcie po stránkach (hĺbka 0), s prístupom prihláseného používateľa. */
const scanCollection = async (req: PayloadRequest, source: UsageSource) => {
  const docs: Record<string, unknown>[] = []
  for (let page = 1; ; page++) {
    const result = await req.payload.find({
      collection: source.slug as CollectionSlug,
      depth: 0,
      limit: PAGE,
      page,
      overrideAccess: false,
      user: req.user,
      ...(source.drafts ? { where: { _status: { equals: 'published' } } } : {}),
    })
    docs.push(...(result.docs as unknown as Record<string, unknown>[]))
    if (!result.hasNextPage) return docs
  }
}

/** Endpoint `GET /api/kit-usage/:collection/:id` — len prihlásený, len kolekcie z options. */
export const usageEndpoint = (config: Config, options: AdminKitUsageOptions): Endpoint => {
  const sources = usageSources(config)
  const blocks = new Map((config.blocks ?? []).map((b) => [b.slug, b as Block]))
  return {
    path: '/kit-usage/:collection/:id',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return json({ error: 'Unauthorized' }, 401)
      const collection = String(req.routeParams?.collection ?? '')
      const id = String(req.routeParams?.id ?? '')
      if (!options.collections.includes(collection) || !id) return json({ error: 'Not found' }, 404)

      const ctx: UsageContext = {
        target: collection,
        id,
        lookup: (slug) => blocks.get(slug),
        richTextBlocks: options.richTextBlocks ?? [],
      }
      // Zdroje sa čítajú naraz; poradie riadkov ostáva podľa configu.
      const scanned = await Promise.all(
        sources
          .filter((s) => refersTo(s.fields, ctx))
          .map(async (source) => ({
            source,
            docs:
              source.kind === 'collection'
                ? await scanCollection(req, source)
                : [
                    (await req.payload.findGlobal({
                      slug: source.slug as GlobalSlug,
                      depth: 0,
                      overrideAccess: false,
                      user: req.user,
                    })) as unknown as Record<string, unknown>,
                  ],
          })),
      )
      const hits: UsageHit[] = []
      for (const { source, docs } of scanned) {
        for (const doc of docs) {
          // Záznam sám seba nepoužíva (napr. fotka v inej fotke).
          if (source.slug === collection && String(doc.id) === id) continue
          const matches = walkFields(doc, source.fields, ctx)
          if (matches.length) hits.push({ source, doc, matches })
        }
      }
      return json(
        usageItems(hits, {
          adminRoute: req.payload.config.routes.admin,
          group: options.group ?? [],
          id,
        }),
      )
    },
  }
}

/** „Použité na webe“: endpoint kitu; zoznam ukáže panel dokumentu (`panel/DocPanel`). */
export const withUsage = (config: Config, options?: AdminKitUsageOptions): Config =>
  options?.collections.length
    ? { ...config, endpoints: [...(config.endpoints ?? []), usageEndpoint(config, options)] }
    : config
