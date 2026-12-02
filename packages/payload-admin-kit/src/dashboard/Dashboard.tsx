import { Link } from '@payloadcms/ui'
import { RenderServerComponent } from '@payloadcms/ui/elements/RenderServerComponent'
import type {
  AdminViewServerProps,
  Collection,
  PayloadRequest,
  SanitizedPermissions,
} from 'payload'
import { formatAdminURL } from 'payload/shared'

import { KitIcon, type KitIconName } from '../nav/icons'
import { SearchButton } from '../nav/SearchButton'
import { translate } from '../shared/text'
import { Kbd } from '../shortcuts/Kbd'
import { DashboardCard } from './Card'
import { loadGlobalStamps } from './recentGlobals'
import { dayPart, firstName, formatRelative, formatToday } from './format'
import {
  docTitle,
  type EntityType,
  latestDate,
  mergeRecent,
  type Operation,
  type RecentItem,
  recentSelect,
  resolveQuickActions,
  whereQuery,
} from './resolve'
import type {
  AdminKitDashboardLabels,
  AdminKitDashboardOptions,
  AdminKitRecentOptions,
  AdminKitTodoItem,
  AdminKitWidgetProps,
} from './types'

/** Props, ktoré plugin posiela prehľadu cez `serverProps`. */
export type DashboardKitProps = {
  dashboard: Omit<AdminKitDashboardOptions, 'labels'>
  labels: AdminKitDashboardLabels
  /** Ikony kolekcií a globalov z `nav.icons`. */
  icons: Record<string, KitIconName>
  /** Veľké pole hľadania (paleta ⌘K je zapnutá cez `nav.search`). */
  search?: boolean
}

type Props = AdminViewServerProps & { kit: DashboardKitProps }

const DEFAULT_RECENT_LIMIT = 5
/** Počet riadkov po kliknutí na „Všetko upravené“ (`?recent=all`). */
const EXPANDED_RECENT_LIMIT = 15

const permissionFor = (
  permissions: SanitizedPermissions | undefined,
  type: EntityType,
  slug: string,
  operation: Operation,
) => {
  const entity = permissions?.[type]?.[slug] as Partial<Record<Operation, boolean>> | undefined
  return Boolean(entity?.[operation])
}

async function loadRecent(
  req: PayloadRequest,
  options: AdminKitRecentOptions,
  {
    canRead,
    href,
    icons,
    globalType,
  }: {
    canRead: (type: EntityType, slug: string) => boolean
    href: (path: `/${string}`) => string
    icons: Record<string, KitIconName>
    globalType: string
  },
): Promise<RecentItem[]> {
  const { payload } = req
  const limit = options.limit ?? DEFAULT_RECENT_LIMIT

  const fromCollections = (options.collections ?? []).map(async (slug): Promise<RecentItem[]> => {
    const collection = (payload.collections as Record<string, Collection | undefined>)[slug]?.config
    if (!collection || !canRead('collections', slug)) return []
    const drafts = Boolean(collection.versions?.drafts)
    const useAsTitle = collection.admin.useAsTitle ?? 'id'
    const { docs } = await payload.find({
      collection: slug as Parameters<typeof payload.find>[0]['collection'],
      sort: '-updatedAt',
      limit,
      // Bez stránkovania Payload nepočíta `totalDocs` (o dotaz menej na kolekciu).
      pagination: false,
      depth: 0,
      draft: drafts,
      // Len polia riadku karty, nie celé dokumenty (rich text, bloky).
      select: recentSelect(useAsTitle, { drafts, upload: Boolean(collection.upload) }),
      req,
      overrideAccess: false,
    })
    const type = translate(collection.labels.singular, req.i18n) || slug
    return docs.map((doc) => {
      const data = doc as unknown as Record<string, unknown>
      return {
        key: `${slug}:${String(data.id)}`,
        title: docTitle(data, useAsTitle),
        type,
        href: href(`/collections/${slug}/${String(data.id)}`),
        icon: icons[slug] ?? 'doc',
        updatedAt: String(data.updatedAt ?? ''),
        status: data._status === 'draft' ? 'draft' : 'published',
      }
    })
  })

  // Globaly: dátumy všetkých z options z jednej cache (`recentGlobals.ts`, kľúč nezávisí od
  // oprávnení), zobrazia sa len tie, ktoré používateľ vidí. Bez žiadneho sa cache nečíta.
  const globalSlugs = options.globals ?? []
  const readable = globalSlugs.filter((slug) => canRead('globals', slug))
  const fromGlobals =
    readable.length === 0
      ? Promise.resolve([])
      : loadGlobalStamps(payload, globalSlugs).then((stamps) =>
          readable.flatMap((slug): RecentItem[] => {
            const global = payload.globals.config.find((g) => g.slug === slug)
            const stamp = stamps[slug]
            if (!global || !stamp) return []
            return [
              {
                key: `global:${slug}`,
                title: translate(global.label, req.i18n) || slug,
                type: globalType,
                href: href(`/globals/${slug}`),
                icon: icons[slug] ?? 'doc',
                updatedAt: stamp.updatedAt,
                status: stamp.status,
              },
            ]
          }),
        )

  const settled = await Promise.allSettled([...fromCollections, fromGlobals])
  const items = settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  return mergeRecent(items, limit)
}

/**
 * Kedy sa naposledy publikovalo: najnovšie uložený záznam, ktorý je na webe. Kolekcie s konceptmi
 * berú len `_status: published` (koncept v hlavnej tabuľke nie je na webe), ostatné a globaly
 * posledné uloženie. Hlavná tabuľka (`draft: false`) nemení `updatedAt` pri ukladaní konceptu
 * publikovaného dokumentu — to ide len do verzií.
 */
async function loadLastPublished(
  req: PayloadRequest,
  source: { collections?: string[]; globals?: string[] },
  canRead: (type: EntityType, slug: string) => boolean,
): Promise<Date | undefined> {
  const { payload } = req
  const fromCollections = (source.collections ?? []).map(async (slug) => {
    const collection = (payload.collections as Record<string, Collection | undefined>)[slug]?.config
    if (!collection || !canRead('collections', slug)) return undefined
    const { docs } = await payload.find({
      collection: slug as Parameters<typeof payload.find>[0]['collection'],
      sort: '-updatedAt',
      limit: 1,
      pagination: false,
      depth: 0,
      draft: false,
      select: { updatedAt: true },
      ...(collection.versions?.drafts ? { where: { _status: { equals: 'published' } } } : {}),
      req,
      overrideAccess: false,
    })
    return (docs[0] as { updatedAt?: string } | undefined)?.updatedAt
  })
  const fromGlobals = (source.globals ?? []).map(async (slug) => {
    if (!payload.globals.config.some((g) => g.slug === slug) || !canRead('globals', slug)) {
      return undefined
    }
    const doc = (await payload.findGlobal({
      slug: slug as Parameters<typeof payload.findGlobal>[0]['slug'],
      depth: 0,
      draft: false,
      select: { updatedAt: true },
      req,
      overrideAccess: false,
    })) as unknown as { updatedAt?: string }
    return doc.updatedAt
  })
  const settled = await Promise.allSettled([...fromCollections, ...fromGlobals])
  return latestDate(settled.map((r) => (r.status === 'fulfilled' ? r.value : undefined)))
}

type TodoRow = AdminKitTodoItem & { count: number; href: string }

/** Riadky karty „Čaká na teba“ s nenulovým počtom (s prístupom používateľa). */
async function loadTodo(
  req: PayloadRequest,
  items: readonly AdminKitTodoItem[],
  {
    canRead,
    href,
    now,
  }: { canRead: (slug: string) => boolean; href: (path: `/${string}`) => string; now: Date },
): Promise<TodoRow[]> {
  const rows = await Promise.all(
    items.map(async (item): Promise<TodoRow | null> => {
      if (!canRead(item.collection)) return null
      const where = typeof item.where === 'function' ? item.where(now) : item.where
      try {
        const { totalDocs } = await req.payload.count({
          collection: item.collection as Parameters<typeof req.payload.count>[0]['collection'],
          where: where as Parameters<typeof req.payload.count>[0]['where'],
          req,
          overrideAccess: false,
        })
        if (totalDocs === 0) return null
        return {
          ...item,
          count: totalDocs,
          href: `${href(`/collections/${item.collection}`)}?${whereQuery(where)}`,
        }
      } catch {
        return null
      }
    }),
  )
  return rows.filter((row): row is TodoRow => row !== null)
}

/** Prehľad adminu (`admin.components.views.dashboard`) podľa návrhu. */
export async function Dashboard({ initPageResult, kit, searchParams }: Props) {
  const { req, permissions, visibleEntities } = initPageResult
  const { payload, i18n, user } = req
  const { dashboard, labels, icons } = kit
  const locale = dashboard.locale ?? 'sk'
  const timeZone = dashboard.timeZone
  const now = new Date()

  const adminRoute = payload.config.routes.admin
  const href = (path: `/${string}`) => formatAdminURL({ adminRoute, path })
  const dashboardHref = formatAdminURL({ adminRoute, path: '' })
  const visible = (type: EntityType, slug: string) =>
    (
      (type === 'collections' ? visibleEntities.collections : visibleEntities.globals) as string[]
    ).includes(slug)
  const can = (type: EntityType, slug: string, operation: Operation) =>
    visible(type, slug) && permissionFor(permissions, type, slug, operation)

  const actions = resolveQuickActions(dashboard.quickActions ?? [], { can, href, icons })
  const canRead = (type: EntityType, slug: string) => can(type, slug, 'read')
  const expanded = searchParams?.recent === 'all'
  const recentOptions = dashboard.recent === false ? undefined : (dashboard.recent ?? {})
  const statusSource = dashboard.status === false ? undefined : (dashboard.status ?? recentOptions)
  const [recent, todo, lastPublished] = await Promise.all([
    !recentOptions
      ? null
      : loadRecent(
          req,
          expanded
            ? { ...recentOptions, limit: Math.max(recentOptions.limit ?? 0, EXPANDED_RECENT_LIMIT) }
            : recentOptions,
          { canRead, href, icons, globalType: labels.global },
        ),
    loadTodo(req, dashboard.todo ?? [], {
      canRead: (slug) => canRead('collections', slug),
      href,
      now,
    }),
    statusSource ? loadLastPublished(req, statusSource, canRead) : undefined,
  ])

  const widgetProps: AdminKitWidgetProps = {
    payload,
    req,
    i18n,
    user,
    now: now.toISOString(),
    timeZone,
    locale,
  }

  const part = dayPart(now, timeZone)
  const hello =
    part === 'morning'
      ? labels.greetingMorning
      : part === 'evening'
        ? labels.greetingEvening
        : labels.greeting
  // `TypedUser` je zjednotenie auth kolekcií (aj API kľúče MCP bez `name`).
  const name = firstName((user as Record<string, unknown> | null | undefined)?.name)
  const widgets = dashboard.widgets ?? []
  const hasAside = todo.length > 0 || widgets.length > 0

  return (
    <div className="kit-dash">
      <header className="kit-dash__head">
        <div className="kit-dash__hello">
          <span className="kit-dash__date">{formatToday(now, { locale, timeZone })}</span>
          <h1 className="kit-dash__title">{name ? `${hello}, ${name}` : hello}</h1>
        </div>
        {kit.search && (
          <SearchButton className="kit-dash__search">
            <KitIcon name="search" />
            <span className="kit-dash__search-text">{labels.search}</span>
            <Kbd keys="mod+k" className="kit-dash__kbd" />
          </SearchButton>
        )}
      </header>

      {statusSource && (
        <p className="kit-dash__status">
          <span className="kit-dash__status-dot" aria-hidden="true" />
          <span className="kit-dash__status-online">{labels.online}</span>
          {lastPublished && (
            <>
              <span aria-hidden="true">·</span>
              <time dateTime={lastPublished.toISOString()}>
                {labels.lastPublished.replace(
                  '{time}',
                  formatRelative(lastPublished, now, {
                    locale,
                    timeZone,
                    justNow: labels.justNow,
                  }),
                )}
              </time>
            </>
          )}
        </p>
      )}

      {actions.length > 0 && (
        <section className="kit-dash__section" aria-labelledby="kit-dash-quick">
          <h2 className="kit-dash__h2" id="kit-dash-quick">
            {labels.quickActions}
          </h2>
          <div className="kit-dash__quick">
            {actions.map((action) => (
              <Link key={action.key} className="kit-dash__qa" href={action.href} prefetch={false}>
                <span className="kit-dash__qa-icon">
                  <KitIcon name={action.icon} />
                </span>
                <span className="kit-dash__qa-text">
                  <span className="kit-dash__qa-label">{action.label}</span>
                  {action.description && (
                    <span className="kit-dash__qa-desc">{action.description}</span>
                  )}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {(recent || hasAside) && (
        <div className="kit-dash__cols">
          {recent && (
            <section className="kit-dash__section kit-dash__main" aria-labelledby="kit-dash-recent">
              <div className="kit-dash__h2-row">
                <h2 className="kit-dash__h2" id="kit-dash-recent">
                  {labels.recent}
                </h2>
                <Link
                  className="kit-dash__more"
                  href={expanded ? dashboardHref : `${dashboardHref}?recent=all`}
                  prefetch={false}
                  scroll={false}
                >
                  {expanded ? labels.fewerEdited : `${labels.allEdited} →`}
                </Link>
              </div>
              {recent.length === 0 ? (
                <p className="kit-dash__empty">{labels.recentEmpty}</p>
              ) : (
                <ul className="kit-recent">
                  {recent.map((item) => (
                    <li key={item.key}>
                      <Link className="kit-recent__card" href={item.href} prefetch={false}>
                        <span className="kit-recent__thumb" aria-hidden="true">
                          <KitIcon name={item.icon} />
                        </span>
                        <span className="kit-recent__text">
                          <span className="kit-recent__title">{item.title}</span>
                          <span className="kit-recent__meta">
                            {item.type} ·{' '}
                            <time dateTime={item.updatedAt}>
                              {formatRelative(new Date(item.updatedAt), now, {
                                locale,
                                timeZone,
                                justNow: labels.justNow,
                              })}
                            </time>{' '}
                            <span
                              className={`kit-recent__status kit-recent__status--${item.status}`}
                            >
                              {item.status === 'draft' ? labels.draft : labels.published}
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {hasAside && (
            <div className="kit-dash__aside">
              {todo.length > 0 && (
                <DashboardCard title={labels.todo}>
                  <ul className="kit-todo">
                    {todo.map((row) => (
                      <li key={`${row.collection}:${row.label}`}>
                        <Link className="kit-todo__row" href={row.href} prefetch={false}>
                          <span
                            className={`kit-todo__count kit-todo__count--${row.tone ?? 'neutral'}`}
                          >
                            {row.count}
                          </span>
                          <span className="kit-todo__text">
                            <span className="kit-todo__label">{row.label}</span>
                            {row.description && (
                              <span className="kit-todo__desc">{row.description}</span>
                            )}
                          </span>
                          <KitIcon name="chevron-right" className="kit-todo__chev" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </DashboardCard>
              )}

              {widgets.map((widget, i) =>
                RenderServerComponent({
                  Component: widget,
                  importMap: payload.importMap,
                  key: `${widget.path}-${i}`,
                  serverProps: widgetProps,
                }),
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
