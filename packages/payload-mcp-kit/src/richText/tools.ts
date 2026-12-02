import type { PayloadRequest } from 'payload'
import { z } from 'zod'

import type { Entities } from '../entities'
import { errorMessage, failure, type McpTool, reply } from '../tools'
import { countLossyNodes, lexicalConverter } from '../patch/markdown'
import { applyOps, LOSSY } from '../patch/ops'
import { saveTouched, whereText } from '../save'
import { blockLookup, type Loaded, load, type Target, targetShape } from '../target'
import { listRichTextPaths, resolveRichTextPath } from './paths'

const unknownPath = (loaded: Loaded, path: string, req: PayloadRequest): string => {
  const paths = listRichTextPaths(loaded.fields, loaded.doc, blockLookup(req))
  return paths.length
    ? `„${path}“ nie je richText pole. Možné cesty: ${paths.join(', ')}.`
    : 'tento dokument nemá žiadne richText polia.'
}

const pathShape = (entities: Entities) => ({
  ...targetShape(entities),
  path: z
    .string()
    .describe(
      'Cesta k richText poľu v bodkovej notácii, napr. `content`, `story.lead`, `layout.<id bloku>.content`. Pri zlej ceste nástroj vypíše možné.',
    ),
})

export const richTextTools = (entities: Entities): McpTool[] => [
  {
    name: 'read_rich_text',
    description:
      'Prečíta richText pole (text článku, odsek, blok textu) ako Markdown. Ostatné nástroje vracajú richText ako Lexical JSON — na čítanie a úpravu textu použi tento nástroj a write_rich_text.',
    parameters: pathShape(entities),
    handler: async (args, req) => {
      const { path, ...target } = args as Target & { path: string }
      try {
        const loaded = await load(req, target, entities, 'find')
        if (typeof loaded === 'string') return failure(loaded)
        const hit = resolveRichTextPath(loaded.fields, loaded.doc, path, blockLookup(req))
        if (!hit) return failure(unknownPath(loaded, path, req))
        const value = hit.container[hit.key]
        if (!value) return reply('(pole je prázdne)')
        const markdown = lexicalConverter.toMarkdown(hit.field, value)
        const lossy = countLossyNodes(value)
        return reply(
          lossy
            ? `${markdown}\n\n(Pole obsahuje ${lossy} prvok(y) — ${LOSSY} —, ktoré Markdown nezobrazí verne; write_rich_text ich bez \`force\` neprepíše.)`
            : markdown,
        )
      } catch (error) {
        return failure(errorMessage(error))
      }
    },
  },
  {
    name: 'write_rich_text',
    description:
      'Prepíše richText pole textom v Markdowne (odseky, **tučné**, *kurzíva*, ## nadpisy, zoznamy, [odkazy](url) — podľa toho, čo pole podporuje). Ostatné polia dokumentu ostanú. Pri kolekciách s konceptmi sa bez `draft` zachová stav dokumentu (publikovaný bez konceptu = zmena na webe, inak do konceptu); `draft: false` publikuje, nepublikovaný koncept však len s `publishDraft: true`. Pred zápisom si pole prečítaj cez read_rich_text.',
    parameters: {
      ...pathShape(entities),
      markdown: z.string().describe('Nový obsah poľa v Markdowne.'),
      draft: z
        .boolean()
        .optional()
        .describe(
          'Len pri kolekciách s konceptmi. false = publikovať, true = uložiť koncept, chýba = zachovať stav dokumentu.',
        ),
      force: z
        .boolean()
        .optional()
        .describe(`true = povoliť zápis, ktorý odstráni alebo pokazí ${LOSSY}.`),
      publishDraft: z
        .boolean()
        .optional()
        .describe(
          'true = s `draft: false` publikovať aj nepublikovaný koncept dokumentu (všetky jeho rozpracované zmeny). Len so súhlasom používateľa.',
        ),
    },
    handler: async (args, req) => {
      const { path, markdown, draft, force, publishDraft, ...target } = args as Target & {
        path: string
        markdown: string
        draft?: boolean
        force?: boolean
        publishDraft?: boolean
      }
      try {
        const loaded = await load(req, target, entities, 'update')
        if (typeof loaded === 'string') return failure(loaded)
        const hit = resolveRichTextPath(loaded.fields, loaded.doc, path, blockLookup(req))
        if (!hit) return failure(unknownPath(loaded, path, req))

        const applied = applyOps(
          loaded.fields,
          loaded.doc,
          [{ op: 'set_markdown', path, markdown, force }],
          blockLookup(req),
          lexicalConverter,
        )
        if (!applied.ok) return failure(applied.error)
        const saved = await saveTouched(
          req,
          loaded,
          target.id,
          { doc: applied.doc, keys: applied.touched },
          { draft, publishDraft },
        )
        if (typeof saved === 'string') return failure(saved)
        const { mode } = saved
        return reply(
          `Uložené. ${whereText(mode)} Text po uložení (čo pole nepodporuje, vypadlo):\n\n${String(applied.results[0].after)}`,
        )
      } catch (error) {
        return failure(errorMessage(error))
      }
    },
  },
]
