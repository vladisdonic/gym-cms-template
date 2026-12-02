/** Čisté funkcie prehľadu: rýchle akcie podľa oprávnení a zoradenie naposledy upravených. */
import type { KitIconName } from '../nav/icons'
import type { AdminKitQuickAction } from './types'

export type EntityType = 'collections' | 'globals'
export type Operation = 'create' | 'read' | 'update'

export type ResolvedQuickAction = {
  key: string
  label: string
  description?: string
  icon: KitIconName
  href: string
}

/**
 * Akcie, na ktoré má používateľ oprávnenie, s odkazom. `href` dostane cestu v admine
 * (napr. `/collections/posts/create`), `can` overí oprávnenie a viditeľnosť.
 */
export const resolveQuickActions = (
  actions: readonly AdminKitQuickAction[],
  {
    can,
    href,
    icons = {},
  }: {
    can: (type: EntityType, slug: string, operation: Operation) => boolean
    href: (path: `/${string}`) => string
    icons?: Record<string, KitIconName>
  },
): ResolvedQuickAction[] =>
  actions.flatMap((action): ResolvedQuickAction[] => {
    const base = { label: action.label, description: action.description }

    if ('global' in action) {
      if (!can('globals', action.global, 'update')) return []
      return [
        {
          ...base,
          key: `global:${action.global}`,
          icon: action.icon ?? icons[action.global] ?? 'doc',
          href: href(`/globals/${action.global}`),
        },
      ]
    }

    const mode = action.action ?? 'create'
    if (!can('collections', action.collection, mode === 'create' ? 'create' : 'read')) return []
    return [
      {
        ...base,
        key: `${mode}:${action.collection}`,
        icon: action.icon ?? (mode === 'create' ? 'plus' : (icons[action.collection] ?? 'doc')),
        href: href(
          mode === 'create'
            ? `/collections/${action.collection}/create`
            : `/collections/${action.collection}`,
        ),
      },
    ]
  })

export type RecentItem = {
  key: string
  title: string
  /** Typ záznamu (jednotné číslo kolekcie, „Stránka“ pri globale). */
  type: string
  href: string
  icon: KitIconName
  /** ISO dátum poslednej úpravy. */
  updatedAt: string
  status: 'draft' | 'published'
}

/** Najnovšie úpravy naprieč kolekciami a globalmi, zostupne podľa `updatedAt`. */
export const mergeRecent = (items: readonly RecentItem[], limit: number): RecentItem[] =>
  [...items]
    .filter((item) => !Number.isNaN(Date.parse(item.updatedAt)))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, limit)

/**
 * `select` pre kartu „Naposledy upravené“: názov (`useAsTitle`), čas úpravy, stav konceptu
 * a pri uploadoch názov súboru. Ostatné polia dokumentu sa nenačítajú.
 */
export const recentSelect = (
  useAsTitle: string,
  { drafts = false, upload = false }: { drafts?: boolean; upload?: boolean } = {},
): Record<string, true> => ({
  ...(useAsTitle !== 'id' ? { [useAsTitle]: true } : {}),
  updatedAt: true,
  ...(drafts ? { _status: true } : {}),
  ...(upload ? { filename: true } : {}),
})

/** Názov dokumentu do zoznamu: pole `useAsTitle`, pri uploadoch názov súboru, inak ID. */
export const docTitle = (doc: Record<string, unknown>, useAsTitle: string): string => {
  const value = doc[useAsTitle]
  if (useAsTitle !== 'id' && (typeof value === 'string' || typeof value === 'number')) {
    const text = String(value).trim()
    if (text) return text
  }
  if (typeof doc.filename === 'string' && doc.filename) return doc.filename
  return String(doc.id ?? '')
}

/**
 * `where` Payloadu → query string zoznamu v admine (`where[_status][equals]=draft`), aby odkaz
 * z karty „Čaká na teba“ otvoril zoznam s rovnakým filtrom.
 */
export const whereQuery = (where: Record<string, unknown>): string => {
  const parts: string[] = []
  const walk = (value: unknown, path: string) => {
    if (Array.isArray(value)) {
      value.forEach((item, i) => walk(item, `${path}[${i}]`))
    } else if (value !== null && typeof value === 'object') {
      for (const [key, inner] of Object.entries(value)) walk(inner, `${path}[${key}]`)
    } else if (value !== undefined) {
      parts.push(`${encodeURIComponent(path)}=${encodeURIComponent(String(value))}`)
    }
  }
  walk(where, 'where')
  return parts.join('&')
}

/** Najnovší platný dátum z reťazcov (ISO); nevalidné a prázdne sa preskočia. */
export const latestDate = (values: ReadonlyArray<string | undefined | null>): Date | undefined => {
  let best: number | undefined
  for (const value of values) {
    const time = value ? Date.parse(value) : Number.NaN
    if (!Number.isNaN(time) && (best === undefined || time > best)) best = time
  }
  return best === undefined ? undefined : new Date(best)
}
