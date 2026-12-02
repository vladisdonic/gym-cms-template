/**
 * Čisté funkcie editora dokumentu: titulok, adresa pod ním, náhľad bloku.
 * Bez Reactu a Payloadu → unit testy.
 */

/** Hodnota v objekte podľa cesty s bodkami (`image.image`). */
export const valueAt = (data: unknown, path: string | undefined): unknown =>
  path
    ? path
        .split('.')
        .reduce<unknown>(
          (acc, key) =>
            acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined,
          data,
        )
    : undefined

/** Titulok je textové pole: nový riadok (Enter, vložený text) → medzera. */
export const oneLine = (value: string): string => value.replace(/\s*[\r\n]+\s*/g, ' ')

/** Adresa pod titulkom: `example.com/blog/clanok`; bez slugu `null`. */
export const docUrl = (
  domain: string | undefined,
  prefix: string | undefined,
  slug: unknown,
): string | null => {
  if (typeof slug !== 'string' || !slug.trim()) return null
  const path = `${(prefix ?? '').replace(/^\/+/, '')}${slug.trim()}`
  const host = (domain ?? '').replace(/^https?:\/\//, '').replace(/\/+$/, '')
  return host ? `${host}/${path}` : `/${path}`
}

type LexicalNode = { type?: unknown; text?: unknown; children?: unknown }

/** Text Lexical uzla (rekurzívne), odstavce oddelené medzerou. */
const nodeText = (node: LexicalNode): string => {
  if (typeof node.text === 'string') return node.text
  if (!Array.isArray(node.children)) return ''
  const parts = (node.children as LexicalNode[]).map(nodeText).filter(Boolean)
  // Blokové uzly (odstavec, nadpis, položka zoznamu) oddelí medzera, inline uzly nie.
  const inline = (node.children as LexicalNode[]).every(
    (c) => typeof c.text === 'string' || c.type === 'link' || c.type === 'linebreak',
  )
  return parts.join(inline ? '' : ' ')
}

/** Prvé vety textu: obyčajný reťazec alebo richText (Lexical JSON `{ root }`). */
export const previewText = (value: unknown, max = 180): string => {
  let text = ''
  if (typeof value === 'string') text = value
  else if (value && typeof value === 'object' && 'root' in value) {
    text = nodeText((value as { root: LexicalNode }).root)
  }
  text = text.replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—-]+$/, '')}…`
}

/** Nadpis bloku: viac riadkov ostane (textarea „Nový riadok = zalomenie“). */
export const previewTitle = (value: unknown): string[] =>
  typeof value === 'string'
    ? value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    : []

/** Texty tlačidiel z array poľa riadku. */
export const previewButtons = (
  data: unknown,
  buttons: { path: string; label: string } | undefined,
): string[] => {
  if (!buttons) return []
  const rows = valueAt(data, buttons.path)
  if (!Array.isArray(rows)) return []
  return rows
    .map((row) => valueAt(row, buttons.label))
    .filter((label): label is string => typeof label === 'string' && Boolean(label.trim()))
    .map((label) => label.trim())
}

/** Upload v dátach formulára: ID (hĺbka 0) alebo dokument s URL. */
export const uploadRef = (value: unknown): { id?: number | string; src?: string } | null => {
  if (typeof value === 'number' || (typeof value === 'string' && value)) return { id: value }
  if (!value || typeof value !== 'object') return null
  const doc = value as {
    id?: unknown
    mimeType?: unknown
    thumbnailURL?: unknown
    url?: unknown
    sizes?: Record<string, { url?: unknown }>
  }
  if (typeof doc.mimeType === 'string' && !doc.mimeType.startsWith('image/')) return null
  const src = [doc.thumbnailURL, doc.sizes?.thumbnail?.url, doc.url].find(
    (u): u is string => typeof u === 'string' && Boolean(u),
  )
  const id = typeof doc.id === 'number' || typeof doc.id === 'string' ? doc.id : undefined
  return src || id !== undefined
    ? { ...(id !== undefined ? { id } : {}), ...(src ? { src } : {}) }
    : null
}
