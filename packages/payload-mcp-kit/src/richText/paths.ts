import type { Field, RichTextField } from 'payload'

import { type BlockLookup, type Container, listPaths, resolvePath } from '../fields/paths'

export type RichTextTarget = {
  field: RichTextField
  /** Objekt v dokumente, ktorý pole drží (dokument, skupina, položka poľa, blok). */
  container: Container
  key: string
}

/**
 * Cesta v bodkovej notácii (`content`, `story.lead`, `layout.<id>.content`) → richText pole
 * a miesto v dátach. Pri nenájdení `undefined`.
 */
export const resolveRichTextPath = (
  fields: Field[],
  data: Container,
  path: string,
  lookup: BlockLookup,
): RichTextTarget | undefined => {
  const hit = resolvePath(fields, data, path, lookup)
  if (!hit || hit.item || hit.field.type !== 'richText') return undefined
  return { field: hit.field, container: hit.container, key: hit.key }
}

/** Všetky richText cesty v konkrétnom dokumente (položky a bloky podľa `id`, inak indexu). */
export const listRichTextPaths = (
  fields: Field[],
  data: Container,
  lookup: BlockLookup,
): string[] => listPaths(fields, data, lookup, (field) => field.type === 'richText')
