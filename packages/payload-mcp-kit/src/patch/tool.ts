import type { PayloadRequest } from 'payload'
import { z } from 'zod'

import type { Entities } from '../entities'
import { saveTouched, whereText } from '../save'
import { blockLookup, type Loaded, load, readDoc, type Target, targetShape } from '../target'
import { errorMessage, failure, type McpTool, reply } from '../tools'
import { lexicalConverter } from './markdown'
import { describeResult } from './format'
import { applyOps, type Op } from './ops'

const path = z
  .string()
  .describe(
    'Cesta v bodkovej notácii: `title`, `story.lead`, `tickets.<id>.price`, `layout.<id>.content`. Riadky a bloky ID (preferované) alebo indexom.',
  )

const opSchema = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('set'),
    path,
    value: z
      .any()
      .describe(
        'Nová hodnota poľa, riadku alebo bloku. Reťazec v richText poli (aj vnorenom) = Markdown.',
      ),
    force: z.boolean().optional().describe('true = povoliť zápis textu, ktorý odstráni bloky.'),
  }),
  z.object({
    op: z.literal('set_markdown'),
    path,
    markdown: z.string().describe('Nový obsah richText poľa v Markdowne.'),
    force: z.boolean().optional().describe('true = povoliť zápis, ktorý odstráni bloky.'),
  }),
  z.object({
    op: z.literal('insert'),
    path: z.string().describe('Pole riadkov alebo blokov, napr. `tickets`, `layout`.'),
    value: z
      .any()
      .describe(
        'Nový riadok (objekt polí) alebo blok (s `blockType`). richText polia v ňom ako Markdown.',
      ),
    index: z.number().int().optional().describe('Pozícia (0 = na začiatok). Chýba = na koniec.'),
  }),
  z.object({
    op: z.literal('move'),
    path: z.string().describe('Riadok alebo blok, napr. `layout.<id>`.'),
    to: z.number().int().describe('Nový index (0 = na začiatok).'),
  }),
  z.object({
    op: z.literal('remove'),
    path: z.string().describe('Riadok alebo blok, napr. `tickets.<id>`.'),
  }),
])

/** Payload ValidationError → „cesta: správa“ pre AI. */
const validationText = (error: unknown): string => {
  const errors = (error as { data?: { errors?: Array<{ path?: string; message?: string }> } }).data
    ?.errors
  if (!Array.isArray(errors) || errors.length === 0) return errorMessage(error)
  return `Payload zmenu neuložil: ${errors.map((e) => `${e.path ?? '?'}: ${e.message ?? ''}`).join('; ')}. Polia a povinné hodnoty ukáže describe_fields.`
}

/** Zmenil sa dokument od posledného čítania? Pri konceptoch platí `updatedAt` verzie aj hlavného záznamu. */
const changedSince = async (
  req: PayloadRequest,
  loaded: Loaded,
  id: string | undefined,
  expected: string,
): Promise<boolean> => {
  if (loaded.doc.updatedAt === expected) return false
  if (!loaded.drafts) return true
  const main = await readDoc(req, loaded, id, false)
  return main.updatedAt !== expected
}

export const patchTool = (entities: Entities): McpTool => ({
  name: 'patch_fields',
  description: `Zmení jednotlivé hodnoty dokumentu alebo globalu podľa cesty bez prepísania zvyšku: cena v jednom riadku, text bloku, nový blok stránky, poradie blokov. Operácie: set (hodnota poľa/riadku/bloku), set_markdown (richText pole v Markdowne), insert (nový riadok/blok do poľa), move (presun riadku/bloku), remove (odstránenie riadku/bloku). Všetky operácie sa uložia naraz, pri chybe v ktorejkoľvek sa neuloží nič. Odpoveď vráti hodnoty pred a po zmene (pri remove celú odstránenú hodnotu) a ID nových riadkov — ďalšie operácie ich adresujú týmto ID. Pred štruktúrnou zmenou si pozri describe_fields.
Koncepty (kolekcie s konceptmi): bez \`draft\` sa zachová stav dokumentu — publikovaný dokument bez konceptu sa zmení na webe, inak zmena ide do konceptu. \`draft: false\` publikuje (aj s prázdnym \`ops\`); ak je posledná verzia nepublikovaný koncept, len s \`publishDraft: true\`. \`draft: true\` uloží len koncept.`,
  parameters: {
    ...targetShape(entities),
    ops: z.array(opSchema).describe('Operácie v poradí, v akom sa majú vykonať.'),
    draft: z
      .boolean()
      .optional()
      .describe(
        'Len pri kolekciách s konceptmi. false = publikovať, true = uložiť koncept, chýba = zachovať stav.',
      ),
    publishDraft: z
      .boolean()
      .optional()
      .describe(
        'true = s `draft: false` publikovať aj nepublikovaný koncept (všetky jeho rozpracované zmeny, aj cudzie). Len so súhlasom používateľa.',
      ),
    expectedUpdatedAt: z
      .string()
      .optional()
      .describe(
        '`updatedAt` z posledného čítania. Ak dokument medzitým niekto uložil, nič sa nezmení.',
      ),
  },
  handler: async (args, req) => {
    const { ops, draft, publishDraft, expectedUpdatedAt, ...target } = args as Target & {
      ops: Op[]
      draft?: boolean
      publishDraft?: boolean
      expectedUpdatedAt?: string
    }
    try {
      const loaded = await load(req, target, entities, 'update')
      if (typeof loaded === 'string') return failure(loaded)
      if (ops.length === 0 && !(loaded.drafts && draft === false)) {
        return failure('chýbajú operácie (`ops`). Prázdne `ops` má zmysel len s `draft: false`.')
      }
      if (expectedUpdatedAt && (await changedSince(req, loaded, target.id, expectedUpdatedAt))) {
        return failure(
          'dokument sa medzitým zmenil (niekto ho uložil), nič sa neuložilo. Prečítaj ho znova a zmenu zopakuj.',
        )
      }

      const applied = applyOps(loaded.fields, loaded.doc, ops, blockLookup(req), lexicalConverter)
      if (!applied.ok) {
        const op = ops[applied.index]
        return failure(
          `operácia ${applied.index + 1} (${op.op} \`${op.path}\`): ${applied.error} Nič sa neuložilo.`,
        )
      }

      let result: Awaited<ReturnType<typeof saveTouched>>
      try {
        result = await saveTouched(
          req,
          loaded,
          target.id,
          { doc: applied.doc, keys: applied.touched },
          { draft, publishDraft },
        )
      } catch (error) {
        return failure(`${validationText(error)} Nič sa neuložilo.`)
      }

      if (typeof result === 'string') return failure(`${result} Nič sa neuložilo.`)
      return reply(
        [
          `Uložené. ${whereText(result.mode)} updatedAt: ${String(result.saved.updatedAt)}`,
          ...applied.results.map(describeResult),
        ].join('\n'),
      )
    } catch (error) {
      return failure(errorMessage(error))
    }
  },
})
