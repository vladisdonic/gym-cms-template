import type { Field, PayloadRequest, Where } from 'payload'
import { z } from 'zod'

import { keyAllows } from '../access'
import { normalize, snippet, walkTexts } from '../content/walk'
import type { Entities } from '../entities'
import { blockLookup, type Doc, readDoc } from '../target'
import { errorMessage, failure, type McpTool, reply } from '../tools'
import { matchRoutes, type RouteMatch, type Routes } from './routes'

const MAX_HITS = 20

type State = 'na webe' | 'v koncepte'

type Scope = {
  kind: 'collection' | 'global'
  slug: string
  title: string
  fields: Field[]
  drafts: boolean
  /** Pole s názvom dokumentu (`admin.useAsTitle`). */
  titleField: string
  /** Kolekcia z adresy: len dokument s touto hodnotou poľa. */
  where?: Where
}

type Hit = { where: string; path: string; labels: string[]; excerpt: string; states: Set<State> }

type Version = { doc: Doc; state?: State }

/**
 * Verzie dokumentov, v ktorých sa hľadá: publikovaná (hlavný záznam) a čakajúci koncept
 * (posledná verzia, ak je koncept). Bez konceptov len hlavný záznam bez označenia stavu.
 */
const versionsOf = async (req: PayloadRequest, scope: Scope): Promise<Version[]> => {
  const read = async (draft: boolean): Promise<Doc[]> =>
    scope.kind === 'global'
      ? [await readDoc(req, scope, undefined, draft)]
      : ((
          await req.payload.find({
            collection: scope.slug as never,
            depth: 0,
            draft,
            pagination: false,
            overrideAccess: false,
            req,
            ...(scope.where ? { where: scope.where } : {}),
          })
        ).docs as unknown as Doc[])
  if (!scope.drafts) return (await read(false)).map((doc) => ({ doc }))
  const [main, latest] = await Promise.all([read(false), read(true)])
  return [
    ...main
      .filter((d) => d._status === 'published')
      .map((doc) => ({ doc, state: 'na webe' as const })),
    ...latest
      .filter((d) => d._status !== 'published')
      .map((doc) => ({ doc, state: 'v koncepte' as const })),
  ]
}

const scopesFor = (
  req: PayloadRequest,
  entities: Entities,
  matches: RouteMatch[] | undefined,
): Scope[] => {
  const { config } = req.payload
  const all: Scope[] = [
    ...entities.collections
      .filter((c) => c.kind === 'content')
      .map((c) => {
        const collection = config.collections.find((x) => x.slug === c.slug)
        return {
          kind: 'collection' as const,
          slug: c.slug,
          title: c.title,
          drafts: c.drafts,
          fields: collection?.fields ?? [],
          titleField: collection?.admin?.useAsTitle ?? 'title',
        }
      }),
    ...entities.globals.map((g) => ({
      kind: 'global' as const,
      slug: g.slug,
      title: g.title,
      drafts: g.drafts,
      fields: config.globals.find((x) => x.slug === g.slug)?.fields ?? [],
      titleField: 'title',
    })),
  ]
  const allowed = all.filter((s) => keyAllows(req, s.slug, 'find'))
  if (!matches) return allowed
  return matches.flatMap((m): Scope[] => {
    const scope = allowed.find((s) => s.kind === m.kind && s.slug === m.slug)
    if (!scope) return []
    return m.kind === 'collection'
      ? [{ ...scope, where: { [m.field]: { equals: m.value } } }]
      : [scope]
  })
}

const whereLabel = (scope: Scope, doc: Doc): string => {
  if (scope.kind === 'global') return `${scope.title} (global \`${scope.slug}\`)`
  const value = doc[scope.titleField] ?? doc.title
  const title = typeof value === 'string' && value ? `„${value}“` : `#${String(doc.id)}`
  return `${scope.title} ${title} (\`${scope.slug}\`, id \`${String(doc.id)}\`)`
}

/** Verzie všetkých rozsahov naraz (nezávislé dotazy), v poradí rozsahov. */
/** Najviac toľko rozsahov naraz — nezahltiť pool spojení DB (serverless Postgres). */
const CONCURRENCY = 4

/** Verzie všetkých rozsahov, najviac `CONCURRENCY` naraz, výsledok v poradí rozsahov. */
const loadAll = async (req: PayloadRequest, scopes: Scope[]) => {
  const out: Array<{ scope: Scope; versions: Version[] }> = new Array(scopes.length)
  let next = 0
  const worker = async () => {
    while (next < scopes.length) {
      const i = next++
      out[i] = { scope: scopes[i], versions: await versionsOf(req, scopes[i]) }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, scopes.length) }, worker))
  return out
}

export const locateTool = (entities: Entities, routes: Routes): McpTool => ({
  name: 'locate',
  description:
    'Nájde, kde na webe je text alebo čo stojí za adresou stránky. `text`: hľadá bez ohľadu na diakritiku a veľkosť písmen vo všetkých textoch kolekcií a globalov (aj v koncepte) a vráti dokument, cestu poľa pre patch_fields/read_rich_text a úryvok. `url`: adresa alebo cesta webu (`/treningy`) → dokumenty, z ktorých sa stránka skladá; spolu s `text` hľadá len v nich.',
  parameters: {
    text: z.string().optional().describe('Hľadaný text, napr. „parkovanie“ (aspoň 2 znaky).'),
    url: z
      .string()
      .optional()
      .describe('Adresa alebo cesta stránky webu, napr. `/blog/novy-clanok`.'),
  },
  handler: async (args, req) => {
    const { text, url } = args as { text?: string; url?: string }
    if (!text?.trim() && !url?.trim()) return failure('zadaj `text`, `url` alebo oboje.')
    try {
      const matches = url ? matchRoutes(routes, url) : undefined
      if (matches && matches.length === 0) {
        const known = [
          ...Object.values(routes.globals ?? {}),
          ...Object.values(routes.collections ?? {}),
        ]
        return failure(
          `adresu „${url}“ nepoznám. Známe adresy: ${[...new Set(known)].join(', ') || 'žiadne'}. Skús locate s \`text\`.`,
        )
      }
      const scopes = scopesFor(req, entities, matches)
      const lookup = blockLookup(req)

      if (!text?.trim()) {
        const lines: string[] = []
        for (const { scope, versions } of await loadAll(req, scopes)) {
          for (const { doc, state } of versions) {
            lines.push(`- ${whereLabel(scope, doc)}${state ? ` · ${state}` : ''}`)
          }
        }
        return reply(
          lines.length
            ? `Adresu „${url}“ skladajú:\n${lines.join('\n')}\nPolia ukáže describe_fields, texty read_rich_text alebo find.`
            : `Za adresou „${url}“ nie je žiadny dokument, ku ktorému má tento prístup právo.`,
        )
      }

      const needle = normalize(text.trim())
      if (needle.length < 2) return failure('hľadaný text musí mať aspoň 2 znaky.')
      const hits = new Map<string, Hit>()
      let total = 0
      for (const { scope, versions } of await loadAll(req, scopes)) {
        for (const { doc, state } of versions) {
          const where = whereLabel(scope, doc)
          for (const entry of walkTexts(scope.fields, doc, lookup)) {
            const excerpt = snippet(entry.text, needle)
            if (!excerpt) continue
            const key = `${where}|${entry.path}|${excerpt}`
            const hit = hits.get(key)
            if (hit) {
              if (state) hit.states.add(state)
              continue
            }
            total++
            if (hits.size >= MAX_HITS) continue
            hits.set(key, {
              where,
              path: entry.path,
              labels: entry.labels,
              excerpt,
              states: new Set(state ? [state] : []),
            })
          }
        }
      }

      if (hits.size === 0) return reply(`„${text}“ sa na webe nenašlo.`)
      const lines = [...hits.values()].map((h, i) => {
        const states = h.states.size ? ` · ${[...h.states].join(' aj ')}` : ''
        return `${i + 1}. ${h.where} · \`${h.path}\` (${h.labels.join(' → ')})${states}\n   ${h.excerpt}`
      })
      const more =
        total > hits.size
          ? `\n(Ďalších ${total - hits.size} nálezov; spresni text alebo pridaj \`url\`.)`
          : ''
      return reply(`Nájdené (${total}) pre „${text}“:\n${lines.join('\n')}${more}`)
    } catch (error) {
      return failure(errorMessage(error))
    }
  },
})
