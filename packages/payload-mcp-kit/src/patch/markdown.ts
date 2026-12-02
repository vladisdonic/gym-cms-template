import {
  convertLexicalToMarkdown,
  convertMarkdownToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

import type { RichTextConverter } from './ops'

/**
 * Uzly Lexicalu, ktoré Markdown nevyjadrí a prevod ich zahodí alebo pokazí: bloky
 * (galéria, citát…), nahraté súbory, vzťahy a interné odkazy na dokumenty.
 */
const isLossy = (node: Record<string, unknown>): boolean => {
  const { type, fields } = node
  if (type === 'block' || type === 'inlineBlock') return true
  if (type === 'upload' || type === 'relationship') return true
  return (
    (type === 'link' || type === 'autolink') &&
    (fields as { linkType?: unknown } | undefined)?.linkType === 'internal'
  )
}

export const countLossyNodes = (node: unknown): number => {
  if (!node || typeof node !== 'object') return 0
  const { children, root } = node as { children?: unknown; root?: unknown }
  const self = isLossy(node as Record<string, unknown>) ? 1 : 0
  const kids = Array.isArray(children)
    ? children.reduce((n: number, c) => n + countLossyNodes(c), 0)
    : 0
  return self + kids + countLossyNodes(root)
}

/** Prevod editorom daného richText poľa (read_rich_text, write_rich_text, patch_fields). */
export const lexicalConverter: RichTextConverter = {
  toLexical: (field, markdown) =>
    convertMarkdownToLexical({ editorConfig: editorConfigFactory.fromField({ field }), markdown }),
  toMarkdown: (field, value) =>
    convertLexicalToMarkdown({
      data: value as SerializedEditorState,
      editorConfig: editorConfigFactory.fromField({ field }),
    }),
  countBlocks: countLossyNodes,
}
