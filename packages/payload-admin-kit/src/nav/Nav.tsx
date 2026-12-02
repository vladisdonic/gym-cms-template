import { NavHamburger, NavWrapper } from '@payloadcms/next/client'
import type { PayloadRequest, ServerProps } from 'payload'
import { formatAdminURL } from 'payload/shared'
import { cache } from 'react'

import { rememberRequestUser } from '../shared/requestUser'
import { translate } from '../shared/text'
import type { AdminKitBrand } from '../types'
import { buildNav, countableSlugs, type NavEntity, roleLabel, type RoleFieldLike } from './build'
import { countKey, readCount, writeCount } from './counts'
import { FOLDERS_PREFERENCE, type FolderPrefs, parseFolderPrefs } from './folders'
import { NavClient } from './NavClient'
import type { AdminKitNavLabels, AdminKitNavOptions } from './types'

/** Props, ktoré plugin posiela navigácii cez `serverProps`. */
export type NavKitProps = {
  brand: AdminKitBrand
  nav: Omit<AdminKitNavOptions, 'labels'>
  labels: AdminKitNavLabels
}

type Props = ServerProps & { req?: PayloadRequest; kit: NavKitProps }

/**
 * Počet záznamov kolekcie s prístupom používateľa. `React.cache` = najviac raz na request,
 * `counts.ts` = najviac raz za TTL naprieč kliknutiami (zmena záznamu ju vymaže).
 */
const countDocs = cache(async (req: PayloadRequest, slug: string): Promise<number | null> => {
  const key = countKey(req.user, slug)
  const cached = readCount(key)
  if (cached !== undefined) return cached
  try {
    const { totalDocs } = await req.payload.count({
      collection: slug as Parameters<typeof req.payload.count>[0]['collection'],
      req,
      overrideAccess: false,
    })
    writeCount(key, totalDocs)
    return totalDocs
  } catch {
    return null
  }
})

/** Zapamätané otvorenie priečinkov prihláseného používateľa (ako `getNavPrefs` Payloadu). */
const readFolderPrefs = cache(async (req: PayloadRequest): Promise<FolderPrefs> => {
  if (!req.user?.collection) return {}
  try {
    const { docs } = await req.payload.find({
      collection: 'payload-preferences',
      depth: 0,
      limit: 1,
      pagination: false,
      req,
      where: {
        and: [
          { key: { equals: FOLDERS_PREFERENCE } },
          { 'user.relationTo': { equals: req.user.collection } },
          { 'user.value': { equals: req.user.id } },
        ],
      },
    })
    return parseFolderPrefs(docs[0]?.value)
  } catch {
    return {}
  }
})

/**
 * Bočný panel adminu (`admin.components.Nav`). Obal `NavWrapper` a `NavHamburger` sú
 * z Payloadu, takže zásuvka na mobile a zbalenie na počítači fungujú ako predtým.
 */
export async function Nav({ payload, permissions, i18n, user, req, visibleEntities, kit }: Props) {
  // Pre bunky zoznamu (nemajú `req`): bez druhého overenia prihlásenia v tom istom requeste.
  // Synchrónne pred prvým `await`, kým sa začnú vykresľovať bunky obsahu stránky. Bez Navu
  // kitu (vlastný Nav projektu) bunky overia prihlásenie samy (`payload.auth`) — len bez úspory.
  if (req) rememberRequestUser(req.user)
  const { config } = payload
  const adminRoute = config.routes.admin
  const href = (path: `/${string}` | '') => formatAdminURL({ adminRoute, path })

  const canRead = (type: 'collections' | 'globals', slug: string) =>
    Boolean(permissions?.[type]?.[slug]?.read)

  const entities: NavEntity[] = [
    ...config.collections
      .filter(
        (c) => visibleEntities?.collections.includes(c.slug) && canRead('collections', c.slug),
      )
      .filter((c) => c.admin.group !== false)
      .map((c): NavEntity => ({
        slug: c.slug,
        type: 'collections',
        label: translate(c.labels.plural, i18n),
        group: c.admin.group ? translate(c.admin.group, i18n) : null,
      })),
    ...config.globals
      .filter((g) => visibleEntities?.globals.includes(g.slug) && canRead('globals', g.slug))
      .filter((g) => g.admin.group !== false)
      .map((g): NavEntity => ({
        slug: g.slug,
        type: 'globals',
        label: translate(g.label, i18n),
        group: g.admin.group ? translate(g.admin.group, i18n) : null,
      })),
  ]

  const model = buildNav(entities, kit.nav, (type, slug) => href(`/${type}/${slug}`))

  // Počty a zapamätané priečinky naraz (nezávislé dotazy do DB)
  const folderPrefsPromise = req ? readFolderPrefs(req) : Promise.resolve<FolderPrefs>({})
  const counts: Record<string, number> = {}
  if (req) {
    const slugs = countableSlugs(model)
    const values = await Promise.all(slugs.map((slug) => countDocs(req, slug)))
    slugs.forEach((slug, i) => {
      const value = values[i]
      if (typeof value === 'number') counts[slug] = value
    })
  }

  const folderPrefs = await folderPrefsPromise

  const authCollection = config.collections.find((c) => c.slug === config.admin.user)
  // `TypedUser` je zjednotenie všetkých auth kolekcií (napr. aj API kľúče MCP bez `email`).
  const fields = user as unknown as Record<string, unknown> | null
  const account = fields
    ? {
        name: typeof fields.name === 'string' && fields.name.trim() ? fields.name.trim() : null,
        email: typeof fields.email === 'string' ? fields.email : '',
        role: roleLabel(
          (authCollection?.fields ?? []) as unknown as RoleFieldLike[],
          kit.nav.roleField ?? 'role',
          fields[kit.nav.roleField ?? 'role'],
          (label) => translate(label, i18n),
        ),
      }
    : null

  return (
    <NavWrapper baseClass="nav">
      <NavClient
        model={model}
        counts={counts}
        labels={kit.labels}
        brand={{
          name: kit.brand.name,
          icon: kit.brand.icon?.src ?? null,
          domain: kit.brand.domain ?? null,
        }}
        search={kit.nav.search === true}
        account={account}
        siteUrl={typeof kit.nav.siteUrl === 'string' ? kit.nav.siteUrl : null}
        homeHref={href('')}
        accountHref={href(config.admin.routes.account)}
        logoutHref={href(config.admin.routes.logout)}
        folderPrefs={folderPrefs}
      />
      <div className="nav__header">
        <div className="nav__header-content">
          <NavHamburger baseClass="nav" />
        </div>
      </div>
    </NavWrapper>
  )
}
