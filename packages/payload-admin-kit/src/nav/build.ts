/**
 * Zostavenie bočného panela z kolekcií a globalov (čisté funkcie, bez Payloadu → unit testy).
 * Skupiny sú podľa `admin.group` v poradí prvého výskytu, ako v predvolenom Nav Payloadu.
 */
import type { KitIconName } from './icons'
import type { AdminKitNavOptions } from './types'

export type NavEntityType = 'collections' | 'globals'

/** Kolekcia alebo global, ktorý používateľ smie vidieť (už preložený). */
export type NavEntity = {
  slug: string
  type: NavEntityType
  label: string
  /** `admin.group`; `null` = bez skupiny. */
  group: string | null
}

export type NavLink = {
  kind: 'link'
  slug: string
  type: NavEntityType
  label: string
  href: string
  icon: KitIconName
  /** Zobraziť počet záznamov (len kolekcie). */
  countable: boolean
}

export type NavFolder = {
  kind: 'folder'
  label: string
  icon: KitIconName
  /** Otvorený po načítaní (aj bez aktívnej položky). */
  open: boolean
  items: NavLink[]
}

export type NavSection = {
  /** Nadpis sekcie; `null` = bez nadpisu. */
  label: string | null
  items: Array<NavLink | NavFolder>
}

export type NavModel = {
  sections: NavSection[]
  footer: NavLink[]
}

export const DEFAULT_NAV_ICON: KitIconName = 'folder'

export type HrefFor = (type: NavEntityType, slug: string) => string

export const buildNav = (
  entities: readonly NavEntity[],
  options: AdminKitNavOptions,
  hrefFor: HrefFor,
): NavModel => {
  const { icons = {}, order = [], folders = {}, footer = [], hideCounts = [] } = options

  const toLink = (entity: NavEntity): NavLink => ({
    kind: 'link',
    slug: entity.slug,
    type: entity.type,
    label: entity.label,
    href: hrefFor(entity.type, entity.slug),
    icon: icons[entity.slug] ?? DEFAULT_NAV_ICON,
    countable: entity.type === 'collections' && !hideCounts.includes(entity.slug),
  })

  const footerSlugs = new Set(footer)
  const footerLinks = footer
    .map((slug) => entities.find((e) => e.slug === slug))
    .filter((e): e is NavEntity => Boolean(e))
    .map(toLink)

  // Skupiny v poradí prvého výskytu (Map zachová poradie vloženia).
  const groups = new Map<string | null, NavEntity[]>()
  for (const entity of entities) {
    if (footerSlugs.has(entity.slug)) continue
    const list = groups.get(entity.group) ?? []
    list.push(entity)
    groups.set(entity.group, list)
  }

  const rank = (slug: string) => {
    const i = order.indexOf(slug)
    return i === -1 ? Number.POSITIVE_INFINITY : i
  }
  // Array.prototype.sort je stabilná → položky mimo `order` ostanú v poradí configu.
  const sortItems = (list: NavEntity[]) => [...list].sort((a, b) => rank(a.slug) - rank(b.slug))

  const sections: NavSection[] = []
  const sectionFor = (label: string | null): NavSection => {
    const found = label === null ? undefined : sections.find((s) => s.label === label)
    if (found) return found
    const section: NavSection = { label, items: [] }
    sections.push(section)
    return section
  }

  for (const [group, list] of groups) {
    const links = sortItems(list).map(toLink)
    const folder = group === null ? undefined : folders[group]

    if (group !== null && folder) {
      sectionFor(folder.in ?? null).items.push({
        kind: 'folder',
        label: group,
        icon: folder.icon ?? DEFAULT_NAV_ICON,
        open: folder.open ?? false,
        items: links,
      })
      continue
    }

    sectionFor(group).items.push(...links)
  }

  return { sections, footer: footerLinks }
}

/** Slugy kolekcií, ktorým treba zistiť počet záznamov. */
export const countableSlugs = (model: NavModel): string[] => {
  const links = model.sections.flatMap((s) =>
    s.items.flatMap((item) => (item.kind === 'folder' ? item.items : [item])),
  )
  return [...links, ...model.footer].filter((l) => l.countable).map((l) => l.slug)
}

/** Je `href` aktívna položka pre `pathname`? (rovnaké pravidlo ako predvolený Nav Payloadu) */
export const isActiveHref = (pathname: string, href: string): boolean =>
  pathname.startsWith(href) && (pathname.length === href.length || pathname[href.length] === '/')

/** Minimum z poľa Payloadu, ktoré potrebuje `roleLabel`. */
export type RoleFieldLike = {
  name?: string
  type: string
  options?: ReadonlyArray<string | { label: unknown; value: string }>
}

/**
 * Popisok roly používateľa z options select poľa auth kolekcie (napr. „Administrátor“).
 * `translate` preloží popisok z configu; bez poľa alebo hodnoty vráti `null`.
 */
export const roleLabel = (
  fields: readonly RoleFieldLike[],
  fieldName: string,
  value: unknown,
  translate: (label: unknown) => string,
): string | null => {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || !raw) return null
  const field = fields.find((f) => f.name === fieldName && f.type === 'select')
  if (!field) return null
  for (const option of field.options ?? []) {
    if (typeof option === 'string') {
      if (option === raw) return option
    } else if (option.value === raw) {
      return translate(option.label) || raw
    }
  }
  return null
}
