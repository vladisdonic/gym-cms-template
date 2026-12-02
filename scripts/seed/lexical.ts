/** Minimálne pomocníky na stavbu Lexical JSON pre seed (formát @payloadcms/richtext-lexical). */

type TextOpts = { italic?: boolean; bold?: boolean }

export type LexicalNode = { type: string; version: number; [k: string]: unknown }

export type LexicalState = {
  root: {
    type: 'root'
    children: LexicalNode[]
    direction: 'ltr'
    format: ''
    indent: number
    version: number
  }
}

const IS_BOLD = 1
const IS_ITALIC = 2

export const text = (value: string, { italic, bold }: TextOpts = {}): LexicalNode => ({
  type: 'text',
  text: value,
  format: (bold ? IS_BOLD : 0) | (italic ? IS_ITALIC : 0),
  detail: 0,
  mode: 'normal',
  style: '',
  version: 1,
})

export const italic = (value: string) => text(value, { italic: true })

const toNode = (child: string | LexicalNode) => (typeof child === 'string' ? text(child) : child)

export const paragraph = (...children: Array<string | LexicalNode>): LexicalNode => ({
  type: 'paragraph',
  children: children.map(toNode),
  direction: 'ltr',
  format: '',
  indent: 0,
  textFormat: 0,
  textStyle: '',
  version: 1,
})

export const heading = (value: string, tag: 'h2' = 'h2'): LexicalNode => ({
  type: 'heading',
  tag,
  children: [text(value)],
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 1,
})

/** Blok (galéria, citát, výsledky). `id` je stabilné, aby opakovaný seed nemenil obsah. */
export const block = (
  id: string,
  blockType: string,
  fields: Record<string, unknown>,
): LexicalNode => ({
  type: 'block',
  fields: { id, blockName: '', blockType, ...fields },
  format: '',
  version: 2,
})

export const root = (...children: LexicalNode[]): LexicalState => ({
  root: { type: 'root', children, direction: 'ltr', format: '', indent: 0, version: 1 },
})
