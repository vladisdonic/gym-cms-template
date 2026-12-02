/**
 * Čas čítania článku: slová z Lexical obsahu (+ perex) / 200 slov za minútu,
 * zaokrúhlené nahor, minimálne 1. `readingTimeOverride` z CMS má prednosť.
 */
import { BLOG } from './copy'

export const WORDS_PER_MINUTE = 200

type Node = { type?: unknown; text?: unknown; children?: unknown; fields?: unknown }

/** Textové polia blokov, ktoré sa čítajú (citát, popisky galérie, výsledky). */
const BLOCK_TEXT_KEYS = new Set(['quote', 'cite', 'caption', 'fighter', 'category', 'result'])

const blockText = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(blockText)
  if (typeof value !== 'object' || value === null) return []
  return Object.entries(value).flatMap(([key, v]) =>
    typeof v === 'string' ? (BLOCK_TEXT_KEYS.has(key) ? [v] : []) : blockText(v),
  )
}

const nodeText = (node: unknown): string[] => {
  if (typeof node !== 'object' || node === null) return []
  const n = node as Node
  const out: string[] = []
  if (n.type === 'text' && typeof n.text === 'string') out.push(n.text)
  if (n.type === 'block') out.push(...blockText(n.fields))
  if (Array.isArray(n.children)) out.push(...n.children.flatMap(nodeText))
  return out
}

/** Všetok čitateľný text z Lexical stavu (`{ root }`). */
export const lexicalText = (content: { root?: unknown } | null | undefined): string =>
  content?.root ? nodeText(content.root).join(' ') : ''

/** Počet slov (oddelené bielymi znakmi; samotná interpunkcia ako „—“ sa nepočíta). */
export const countWords = (text: string): number =>
  text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length

export const readingMinutes = (post: {
  content?: { root?: unknown } | null
  lead?: string | null
  excerpt?: string | null
  readingTimeOverride?: number | null
}): number => {
  const override = post.readingTimeOverride
  if (typeof override === 'number' && override > 0) return Math.round(override)
  const words = countWords(
    [post.lead?.trim() || post.excerpt || '', lexicalText(post.content)].join(' '),
  )
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))
}

/** „4 min čítania“. */
export const readingTime = (post: Parameters<typeof readingMinutes>[0]): string =>
  BLOG.readingTime(readingMinutes(post))
