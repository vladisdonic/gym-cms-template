import { z } from 'zod'

import type { Entities } from '../entities'
import { blockLookup, entityOf, type Target, targetShape } from '../target'
import { failure, type McpTool, reply } from '../tools'
import { describeFields } from './describe'

export const describeTool = (entities: Entities): McpTool => {
  const { id: _id, ...shape } = targetShape(entities)
  return {
    name: 'describe_fields',
    description:
      'Vypíše polia kolekcie alebo globalu: cesta, typ, label, povinné, možnosti výberu, kam vedie vzťah, typy blokov a ich polia. Použi pred patch_fields alebo pred vytvorením stránky z blokov, aby si poskladal platný riadok či blok. `<id>` v ceste nahraď ID riadku/bloku z dokumentu (alebo indexom).',
    parameters: {
      ...shape,
      path: z
        .string()
        .optional()
        .describe(
          'Len podstrom: pole (`tickets`, `story.lead`) alebo typ bloku v poli blokov (`layout.text`).',
        ),
    },
    handler: async (args, req) => {
      const { path, ...target } = args as Target & { path?: string }
      const entity = entityOf(req, target, entities, 'find')
      if (typeof entity === 'string') return failure(entity)
      const out = describeFields(entity.fields, blockLookup(req), path)
      if (out === undefined) {
        return failure(
          `cesta „${path}“ v ${entity.slug} neexistuje. Zavolaj describe_fields bez \`path\`.`,
        )
      }
      return reply(`${entity.slug}:\n${out}`)
    },
  }
}
