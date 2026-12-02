/**
 * Logika palety príkazov (⌘K): položky z configu a oprávnení, filtrovanie, dotaz na REST
 * a ovládanie klávesnicou. Čisté funkcie bez Reactu a Payloadu → unit testy.
 */
import { resolveQuickActions } from '../dashboard/resolve'
import type { AdminKitQuickAction } from '../dashboard/types'
import { DEFAULT_NAV_ICON } from '../nav/build'
import type { KitIconName } from '../nav/icons'
import { type KitI18n, translate } from '../shared/text'
import type { AdminKitCommandLabels } from './types'

export type CommandEntityType = 'collections' | 'globals'

/** Kolekcia alebo global, ktorý používateľ vidí (texty už preložené). */
export type CommandEntity = {
  type: CommandEntityType
  slug: string
  /** Jednotné číslo kolekcie, názov globalu. */
  label: string
  /** Množné číslo kolekcie (zoznam). */
  plural?: string
  /** Preložené `admin.group`; `null` = bez skupiny. */
  group: string | null
  /** Pole s názvom záznamu (`admin.useAsTitle`), len kolekcie. */
  titleField?: string
}

export type CommandItem = {
  id: string
  label: string
  /** Text vpravo (skupina, typ záznamu). */
  sub?: string
  href: string
  icon: KitIconName
  /**
   * Príkaz bez navigácie: `theme` = prepnúť tmavý režim, `shortcuts` = prehľad klávesových
   * skratiek.
   */
  run?: 'theme' | 'shortcuts'
  /** Odkaz mimo admin (web) — otvorí sa v novom okne. */
  external?: boolean
  /** Rýchla skratka položky (`g c`), ukáže sa vpravo, keď sú rýchle skratky zapnuté. */
  keys?: string
}

export type CommandGroup = {
  id: string
  label: string
  items: CommandItem[]
}

export type CommandStatic = {
  /** Sekcia, kde práve som (napr. „Nový tréner“ v Tréneroch), navrchu palety. */
  context?: CommandItem[]
  goTo: CommandItem[]
  globals: CommandItem[]
  actions: CommandItem[]
}

/** Kolekcia, v ktorej paleta hľadá záznamy. */
export type SearchTarget = {
  slug: string
  titleField: string
  /** Nadpis skupiny výsledkov (množné číslo). */
  label: string
  /** Popiska pri zázname (jednotné číslo). */
  sub: string
  icon: KitIconName
}

/** Cesta v admine (`/collections/posts`) → plná adresa (`/admin/collections/posts`). */
export type HrefFn = (path: `/${string}`) => string

// ---------------------------------------------------------------------------
// Config → entity
// ---------------------------------------------------------------------------

/** Minimum z klientskeho configu Payloadu, ktoré paleta potrebuje. */
export type ClientEntityLike = {
  slug: string
  label?: unknown
  labels?: { singular?: unknown; plural?: unknown }
  admin?: { group?: unknown; hidden?: unknown; useAsTitle?: string }
}

const isInternal = (entity: ClientEntityLike) =>
  entity.slug.startsWith('payload-') || entity.admin?.hidden === true

/**
 * Kolekcie a globaly, ktoré používateľ smie čítať, s preloženými popiskami. Interné
 * kolekcie Payloadu (`payload-*`) a skryté (`admin.hidden: true`) vynechá.
 */
export const entitiesFromConfig = (
  config: { collections: readonly ClientEntityLike[]; globals: readonly ClientEntityLike[] },
  canRead: (type: CommandEntityType, slug: string) => boolean,
  i18n?: KitI18n,
): CommandEntity[] => {
  const group = (entity: ClientEntityLike) => translate(entity.admin?.group, i18n) || null

  const collections = config.collections
    .filter((c) => !isInternal(c) && canRead('collections', c.slug))
    .map((c): CommandEntity => ({
      type: 'collections',
      slug: c.slug,
      label: translate(c.labels?.singular, i18n) || c.slug,
      plural: translate(c.labels?.plural, i18n) || c.slug,
      group: group(c),
      titleField:
        c.admin?.useAsTitle && c.admin.useAsTitle !== 'id' ? c.admin.useAsTitle : undefined,
    }))

  const globals = config.globals
    .filter((g) => !isInternal(g) && canRead('globals', g.slug))
    .map((g): CommandEntity => ({
      type: 'globals',
      slug: g.slug,
      label: translate(g.label, i18n) || g.slug,
      group: group(g),
    }))

  return [...collections, ...globals]
}

// ---------------------------------------------------------------------------
// Statické položky (navigácia, globaly, akcie)
// ---------------------------------------------------------------------------

export const buildStatic = ({
  entities,
  actions,
  can,
  icons = {},
  labels,
  href,
  site,
  goTo: goToMap,
}: {
  entities: readonly CommandEntity[]
  actions: readonly AdminKitQuickAction[]
  can: (type: CommandEntityType, slug: string, operation: 'create' | 'read' | 'update') => boolean
  icons?: Record<string, KitIconName>
  labels: Pick<AdminKitCommandLabels, 'home' | 'global'> &
    Partial<Pick<AdminKitCommandLabels, 'toggleTheme' | 'openSite' | 'shortcuts'>>
  href: HrefFn
  /** Web projektu pre príkaz „Otvoriť web {domain}“. */
  site?: { url: string; domain?: string } | null
  /**
   * Skoky `G` + písmeno (slug / `home` → malé písmeno) pre skratky pri položkách; `undefined` =
   * skratky vypnuté (bez príkazu „Klávesové skratky“).
   */
  goTo?: Record<string, string>
}): CommandStatic => {
  const keys = (slug: string) => {
    const key = goToMap?.[slug]
    return key ? { keys: `g ${key}` } : {}
  }

  const goTo: CommandItem[] = [
    { id: 'home', label: labels.home, href: href('/'), icon: 'home', ...keys('home') },
    ...entities
      .filter((e) => e.type === 'collections')
      .map((e): CommandItem => ({
        id: `list:${e.slug}`,
        label: e.plural ?? e.label,
        sub: e.group ?? undefined,
        href: href(`/collections/${e.slug}`),
        icon: icons[e.slug] ?? DEFAULT_NAV_ICON,
        ...keys(e.slug),
      })),
  ]

  const globals = entities
    .filter((e) => e.type === 'globals')
    .map((e): CommandItem => ({
      id: `global:${e.slug}`,
      label: e.label,
      sub: e.group ?? labels.global,
      href: href(`/globals/${e.slug}`),
      icon: icons[e.slug] ?? DEFAULT_NAV_ICON,
      ...keys(e.slug),
    }))

  const resolved = resolveQuickActions(actions, { can, href, icons }).map((a): CommandItem => ({
    id: `action:${a.key}`,
    label: a.label,
    sub: a.description,
    href: a.href,
    icon: a.icon,
  }))

  const commands: CommandItem[] = [
    ...(labels.toggleTheme
      ? [
          {
            id: 'cmd:theme',
            label: labels.toggleTheme,
            href: '',
            icon: 'moon',
            run: 'theme',
          } as const,
        ]
      : []),
    ...(site && labels.openSite
      ? [
          {
            id: 'cmd:site',
            label: fill(labels.openSite, { domain: site.domain ?? site.url }).trim(),
            href: site.url,
            icon: 'external' as const,
            external: true,
          },
        ]
      : []),
    // Skratky sú zapnuté práve vtedy, keď prišla mapa skokov (aj prázdna).
    ...(goToMap && labels.shortcuts
      ? [
          {
            id: 'cmd:shortcuts',
            label: labels.shortcuts,
            href: '',
            icon: 'keyboard',
            run: 'shortcuts',
            keys: '?',
          } as const,
        ]
      : []),
  ]

  return { goTo, globals, actions: [...resolved, ...commands] }
}

/**
 * Sekcia, kde práve som: v kolekcii s oprávnením create akcia „Nový …“ navrchu palety.
 * Text: vlastný z `command.newLabels` („Nový tréner“), inak rýchla akcia s rovnakým cieľom
 * („Nový článok“, presunie sa zo skupiny akcií bez duplicity), inak „Nový záznam“ s názvom
 * kolekcie vpravo.
 */
export const withContext = (
  statics: CommandStatic,
  {
    slug,
    entities,
    can,
    href,
    labels,
    newLabels = {},
  }: {
    slug: string | null
    entities: readonly CommandEntity[]
    can: (type: CommandEntityType, slug: string, operation: 'create') => boolean
    href: HrefFn
    labels: Pick<AdminKitCommandLabels, 'newRecord'>
    /** Vlastný text podľa kolekcie (`command.newLabels`), má prednosť. */
    newLabels?: Record<string, string>
  },
): CommandStatic => {
  const target = newRecordTarget({ slug, entities, can, href, newLabels })
  if (!target) return statics
  const quick = statics.actions.find((item) => item.href === target.href)
  const item: CommandItem = {
    id: `context:new:${target.entity.slug}`,
    label: target.label ?? quick?.label ?? labels.newRecord,
    // „Nový záznam“ potrebuje názov kolekcie, vlastný text nie.
    ...(target.label
      ? {}
      : quick
        ? { sub: quick.sub }
        : { sub: target.entity.plural ?? target.entity.label }),
    href: target.href,
    icon: quick?.icon ?? 'plus',
    keys: 'n',
  }
  return {
    ...statics,
    context: [item],
    actions: statics.actions.filter((a) => a.href !== target.href),
  }
}

/**
 * Texty „nový záznam“ podľa kolekcie: z rýchlych akcií „create“ („Nový článok“), prepísané
 * vlastnými z `command.newLabels`. Paleta aj skratka `N` tak ukážu rovnaký text.
 */
export const newLabelsFrom = (
  actions: readonly AdminKitQuickAction[],
  own: Record<string, string> = {},
): Record<string, string> => ({
  ...Object.fromEntries(
    actions.flatMap((a) =>
      'collection' in a && (a.action ?? 'create') === 'create' ? [[a.collection, a.label]] : [],
    ),
  ),
  ...own,
})

/**
 * Nový záznam v kolekcii, kde práve som (paleta „Táto sekcia“ aj skratka `N`): kolekcia,
 * ktorú používateľ vidí a smie v nej vytvárať, adresa formulára a vlastný text, ak je.
 */
export const newRecordTarget = ({
  slug,
  entities,
  can,
  href,
  newLabels = {},
}: {
  slug: string | null
  entities: readonly CommandEntity[]
  can: (type: CommandEntityType, slug: string, operation: 'create') => boolean
  href: HrefFn
  newLabels?: Record<string, string>
}): { entity: CommandEntity; href: string; label?: string } | null => {
  const entity = slug ? entities.find((e) => e.type === 'collections' && e.slug === slug) : null
  if (!entity || !can('collections', entity.slug, 'create')) return null
  const label = newLabels[entity.slug]
  return {
    entity,
    href: href(`/collections/${entity.slug}/create`),
    ...(label ? { label } : {}),
  }
}

// ---------------------------------------------------------------------------
// Hľadanie
// ---------------------------------------------------------------------------

/** Malé písmená bez diakritiky („Cenník“ → „cennik“). */
export const normalize = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('sk').trim()

/** Všetky slová dotazu sa nachádzajú v niektorom z textov (bez ohľadu na diakritiku). */
export const matches = (query: string, ...texts: Array<string | undefined>): boolean => {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const haystack = normalize(texts.filter(Boolean).join(' '))
  return words.every((word) => haystack.includes(word))
}

/**
 * Skupiny bez výsledkov z REST: bez dotazu navigácia a akcie, s dotazom zhodné položky
 * navigácie a globalov. Akcie a príkazy ostávajú aj pri dotaze (návrh : „Príkazy“
 * pod výsledkami); ak niektoré dotazu zodpovedajú, ukážu sa len tie.
 */
export const filterStatic = (
  items: CommandStatic,
  query: string,
  labels: Pick<AdminKitCommandLabels, 'goTo' | 'globals' | 'actions'> &
    Partial<Pick<AdminKitCommandLabels, 'context'>>,
): { before: CommandGroup[]; actions: CommandGroup | null } => {
  const q = query.trim()
  const pick = (list: CommandItem[]) => list.filter((item) => matches(q, item.label, item.sub))
  const matchedActions = q ? pick(items.actions) : []
  const context = items.context ?? []
  const contextGroup = {
    id: 'context',
    label: labels.context ?? '',
    items: q ? pick(context) : context,
  }
  const before: CommandGroup[] = q
    ? [
        contextGroup,
        { id: 'goto', label: labels.goTo, items: pick(items.goTo) },
        { id: 'globals', label: labels.globals, items: pick(items.globals) },
      ]
    : [contextGroup, { id: 'goto', label: labels.goTo, items: items.goTo }]
  return {
    before: before.filter((g) => g.items.length > 0),
    actions: items.actions.length
      ? {
          id: 'actions',
          label: labels.actions,
          items: matchedActions.length ? matchedActions : items.actions,
        }
      : null,
  }
}

/**
 * Kolekcie na hľadanie: z options (`command.collections`) alebo všetky s `useAsTitle`.
 * Kolekciu bez poľa s názvom alebo bez prístupu vynechá.
 */
export const searchTargets = (
  entities: readonly CommandEntity[],
  slugs: readonly string[] | undefined,
  icons: Record<string, KitIconName> = {},
): SearchTarget[] => {
  const collections = entities.filter(
    (e): e is CommandEntity & { titleField: string } =>
      e.type === 'collections' && Boolean(e.titleField),
  )
  const chosen = slugs
    ? slugs
        .map((slug) => collections.find((c) => c.slug === slug))
        .filter((c): c is (typeof collections)[number] => Boolean(c))
    : collections
  return chosen.map((c) => ({
    slug: c.slug,
    titleField: c.titleField,
    label: c.plural ?? c.label,
    sub: c.label,
    icon: icons[c.slug] ?? DEFAULT_NAV_ICON,
  }))
}

/**
 * Query string pre REST `GET /api/{slug}`: `like` na poli s názvom, len to pole, bez
 * prepojení, najnovšie úpravy prvé. `draft=true` = aktuálny názov aj pri neuloženom koncepte.
 * `pagination=false`: paleta celkový počet nepotrebuje (o COUNT menej na kolekciu a výraz).
 */
export const searchQuery = ({
  titleField,
  query,
  limit,
}: {
  titleField: string
  query: string
  limit: number
}): string => {
  const params = new URLSearchParams()
  params.set(`where[${titleField}][like]`, query.trim())
  params.set(`select[${titleField}]`, 'true')
  params.set('limit', String(limit))
  params.set('depth', '0')
  params.set('sort', '-updatedAt')
  params.set('draft', 'true')
  params.set('pagination', 'false')
  return params.toString()
}

/** Dokumenty z REST → položky s odkazom na detail. */
export const docItems = (
  target: SearchTarget,
  docs: readonly unknown[],
  href: HrefFn,
  untitled: string,
): CommandItem[] =>
  docs.flatMap((doc): CommandItem[] => {
    if (!doc || typeof doc !== 'object') return []
    const record = doc as Record<string, unknown>
    const id = record.id
    if (typeof id !== 'string' && typeof id !== 'number') return []
    const title = record[target.titleField]
    return [
      {
        id: `doc:${target.slug}:${id}`,
        label: typeof title === 'string' && title.trim() ? title : untitled,
        sub: target.sub,
        href: href(`/collections/${target.slug}/${encodeURIComponent(String(id))}`),
        icon: target.icon,
      },
    ]
  })

/**
 * Výsledky z REST pre aktuálny dotaz. Kým beží hľadanie nového textu, ostanú z predchádzajúceho
 * len záznamy, ktoré novému textu zodpovedajú (nebliká to a Enter neotvorí nesúvisiaci záznam).
 */
export const docGroupsFor = (
  found: { query: string; groups: readonly CommandGroup[] },
  query: string,
): CommandGroup[] => {
  const q = query.trim()
  if (!q) return []
  if (found.query === q) return [...found.groups]
  return found.groups
    .map((g) => ({ ...g, items: g.items.filter((item) => matches(q, item.label)) }))
    .filter((g) => g.items.length > 0)
}

/** Poradie skupín: navigácia a globaly, výsledky z kolekcií, akcie. Prázdne vynechá. */
export const assembleGroups = (
  statics: { before: CommandGroup[]; actions: CommandGroup | null },
  docGroups: readonly CommandGroup[],
): CommandGroup[] =>
  [...statics.before, ...docGroups, ...(statics.actions ? [statics.actions] : [])].filter(
    (g) => g.items.length > 0,
  )

export const flattenGroups = (groups: readonly CommandGroup[]): CommandItem[] =>
  groups.flatMap((g) => g.items)

/** Časť textu položky; `match` = zhoda s dotazom (zvýraznená). */
export type TextPart = { text: string; match: boolean }

/**
 * Rozdelí text na časti so zhodou so slovami dotazu (bez ohľadu na diakritiku a veľkosť
 * písmen): „Ako prebieha spolupráca“ + „spolu“ → […, { text: 'spolu', match: true }, …].
 */
export const highlightParts = (text: string, query: string): TextPart[] => {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (!text || words.length === 0) return text ? [{ text, match: false }] : []

  // Normalizovaný text znak po znaku s indexom pôvodného znaku (NFD môže znak rozšíriť).
  const chars = Array.from(text)
  let flat = ''
  const origin: number[] = []
  chars.forEach((char, i) => {
    // bez trim(): medzery ostanú, aby sa slovo nezhodovalo cez hranicu slov
    const n = char.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('sk')
    for (const c of n) {
      flat += c
      origin.push(i)
    }
  })

  const marked = new Array<boolean>(chars.length).fill(false)
  for (const word of words) {
    let from = flat.indexOf(word)
    while (from !== -1) {
      for (let k = from; k < from + word.length; k++) marked[origin[k]] = true
      from = flat.indexOf(word, from + word.length)
    }
  }

  const parts: TextPart[] = []
  chars.forEach((char, i) => {
    const last = parts[parts.length - 1]
    if (last && last.match === marked[i]) last.text += char
    else parts.push({ text: char, match: marked[i] })
  })
  return parts
}

// ---------------------------------------------------------------------------
// Klávesnica
// ---------------------------------------------------------------------------

export type KeyLike = {
  key: string
  code?: string
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

const withModifier = (e: KeyLike) => Boolean(e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey

/** ⌘↵ / Ctrl+Enter = otvoriť vybranú položku v novom okne. */
export const isNewWindowEnter = (e: KeyLike): boolean =>
  e.key === 'Enter' && Boolean(e.metaKey || e.ctrlKey)

/** ⌘K na Macu, Ctrl+K inde. `code` pokryje rozloženia, kde kláves K dáva iný znak. */
export const isCommandShortcut = (e: KeyLike): boolean =>
  withModifier(e) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK')

/** ⌘\ / Ctrl+\ (prepínač náhľadu). Na slovenskej klávesnici je `\` pod Alt → aj `code`. */
export const isPreviewShortcut = (e: KeyLike): boolean =>
  Boolean(e.metaKey || e.ctrlKey) && !e.shiftKey && (e.key === '\\' || e.code === 'Backslash')

/** Index po šípke; na konci zoznamu skočí na začiatok a naopak. `-1` = prázdny zoznam. */
export const moveIndex = (index: number, delta: number, length: number): number => {
  if (length <= 0) return -1
  if (index < 0) return delta > 0 ? 0 : length - 1
  return (((index + delta) % length) + length) % length
}

/**
 * Nový aktívny index pre šípky v comboboxe, `null` = kláves zoznam nemení (Home/End ostávajú
 * kurzoru v poli, ako v APG vzore combobox).
 */
export const indexForKey = (key: string, index: number, length: number): number | null => {
  if (key === 'ArrowDown') return moveIndex(index, 1, length)
  if (key === 'ArrowUp') return moveIndex(index, -1, length)
  return null
}

/** `{name}` v texte → hodnota. */
export const fill = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  )
