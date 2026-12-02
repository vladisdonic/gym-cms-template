import type {
  CollectionSlug,
  ListViewClientProps,
  ListViewServerPropsOnly,
  Payload,
  TypedUser,
} from 'payload'
import { unstable_cache } from 'next/cache'
import { formatAdminURL } from 'payload/shared'

import { clientProps, formatDate } from '../list/model'
import { serverListView } from '../list/serverView'
import { MediaLibrary } from './MediaLibrary'
import {
  dimensions,
  fileMeta,
  filesCount,
  focalOf,
  formatBytes,
  mediaKind,
  mediaWhere,
  previewUrl,
  sizeWidths,
} from './model'
import type { MediaCounts, MediaFilter, MediaItem, MediaKitProps } from './types'

type Props = ListViewClientProps & ListViewServerPropsOnly & { kit: MediaKitProps }

type Doc = Record<string, unknown>

const str = (value: unknown): string => (typeof value === 'string' ? value : '')

/**
 * Súčet veľkostí celej kolekcie. Payload nemá agregáciu, preto sa kolekcia prečíta celá — ale
 * len keď sa zmení: výsledok je v cache Next.js s kľúčom „počet súborov + posledná úprava +
 * používateľ“, takže nahratie, zmazanie či výmena súboru ho prepočíta a bežné načítanie
 * zoznamu (hľadanie, strana, uloženie alt textu) ide z cache.
 */
const totalBytes = (
  payload: Payload,
  user: TypedUser | null | undefined,
  slug: CollectionSlug,
  version: string,
): Promise<number> =>
  unstable_cache(
    async () => {
      const { docs } = await payload.find({
        collection: slug,
        select: { filesize: true },
        depth: 0,
        pagination: false,
        overrideAccess: false,
        user,
      })
      return (docs as Doc[]).reduce(
        (sum, doc) => sum + (typeof doc.filesize === 'number' ? doc.filesize : 0),
        0,
      )
    },
    ['kit-media-bytes', slug, String(user?.id ?? ''), version],
    { revalidate: 86_400 },
  )()

/** Počty pre filtre a súčet veľkostí, s oprávneniami prihláseného. */
const loadSummary = async (
  payload: Payload,
  user: TypedUser | null | undefined,
  collection: string,
  altField: string,
): Promise<{ counts: MediaCounts; bytes: number | null }> => {
  const slug = collection as CollectionSlug
  const count = async (filter: MediaFilter) => {
    const { totalDocs } = await payload.count({
      collection: slug,
      where: mediaWhere(filter, altField),
      overrideAccess: false,
      user,
    })
    return totalDocs
  }
  const [counts, latest] = await Promise.all([
    Promise.all((['all', 'image', 'video', 'document', 'noAlt'] as const).map(count))
      .then(([all, image, video, document, noAlt]) => ({ all, image, video, document, noAlt }))
      .catch(() => null),
    payload
      .find({
        collection: slug,
        select: { updatedAt: true },
        sort: '-updatedAt',
        limit: 1,
        depth: 0,
        pagination: false,
        overrideAccess: false,
        user,
      })
      .then(({ docs }) => String((docs[0] as Doc | undefined)?.updatedAt ?? ''))
      .catch(() => null),
  ])
  if (!counts || latest === null) return { counts, bytes: null }
  const bytes = await totalBytes(payload, user, slug, `${counts.all}:${latest}`).catch(() => null)
  return { counts, bytes }
}

/** Polia, ktoré dlaždica a detail čítajú (url a náhľady Payload skladá z filename, sizes,
 * `prefix`/`_objectKey`; polia, ktoré kolekcia nemá, Payload v `select` ignoruje). */
const itemSelect = (altField: string, hasFocal: boolean): Record<string, true> => ({
  filename: true,
  mimeType: true,
  url: true,
  thumbnailURL: true,
  sizes: true,
  width: true,
  height: true,
  filesize: true,
  createdAt: true,
  prefix: true,
  _objectKey: true,
  [altField]: true,
  ...(hasFocal ? { focalX: true, focalY: true } : {}),
})

/**
 * Polia dlaždíc aktuálnej strany jedným dotazom (s oprávneniami prihláseného). Zoznam Payloadu
 * môže mať len stĺpce tabuľky (`enableListViewSelectAPI`), dlaždica potrebuje aj rozmery,
 * veľkosť či veľkosti obrázka.
 */
const loadItems = async (
  payload: Payload,
  user: TypedUser | null | undefined,
  slug: CollectionSlug,
  ids: Array<number | string>,
  select: Record<string, true>,
): Promise<Map<string, Doc>> => {
  if (ids.length === 0) return new Map()
  try {
    const { docs } = await payload.find({
      collection: slug,
      where: { id: { in: ids } },
      select,
      depth: 0,
      pagination: false,
      overrideAccess: false,
      user,
    })
    return new Map((docs as unknown as Doc[]).map((doc) => [String(doc.id), doc]))
  } catch {
    return new Map()
  }
}

/**
 * Knižnica médií. Obalí List view Payloadu ako galéria článkov: v režime
 * tabuľky je to nezmenený `DefaultListView`, v mriežke dostane namiesto tabuľky dlaždice
 * s detailom. Hľadanie, filtre a stránkovanie ostávajú Payloadu.
 */
export async function MediaListView(props: Props) {
  const { collectionConfig, data, i18n, kit, payload, user } = props
  const { altField, labels } = kit
  const slug = collectionConfig.slug
  const docs = (data?.docs ?? []) as Doc[]
  const hasFocal = collectionConfig.flattenedFields.some((field) => field.name === 'focalX')
  const adminRoute = payload.config.routes.admin

  const ids = docs
    .map((doc) => doc.id)
    .filter((id): id is number | string => typeof id === 'number' || typeof id === 'string')
  // Tabuľka (voľba v cookie) dlaždice nepotrebuje; filtre a súhrn ukazuje v oboch režimoch.
  const serverView = await serverListView(slug, 'gallery')
  const isGallery = serverView === 'gallery'
  const [{ counts, bytes }, loaded] = await Promise.all([
    loadSummary(payload, user, slug, altField),
    isGallery
      ? loadItems(payload, user, slug as CollectionSlug, ids, itemSelect(altField, hasFocal))
      : new Map<string, Doc>(),
  ])

  const items: MediaItem[] = (isGallery ? docs : []).map((row) => {
    const id = String(row.id)
    const doc = { ...row, ...loaded.get(id) }
    const kind = mediaKind(doc.mimeType)
    const url = str(doc.url) || undefined
    const dims = dimensions(doc.width, doc.height)
    return {
      id,
      href: formatAdminURL({
        adminRoute,
        path: `/collections/${slug}/${encodeURIComponent(id)}`,
      }),
      name: str(doc.filename) || id,
      kind,
      thumb: kind === 'video' ? url : kind === 'image' ? str(doc.thumbnailURL) || url : undefined,
      preview: kind === 'image' ? previewUrl(doc) : kind === 'video' ? url : undefined,
      url,
      alt: str(doc[altField]),
      meta: fileMeta(doc, labels.video),
      dimensions: dims ? `${dims} px` : undefined,
      size: formatBytes(doc.filesize, i18n.language) || undefined,
      uploaded: formatDate(doc.createdAt, i18n.language) || undefined,
      widths: sizeWidths(doc.sizes),
      focal: hasFocal && kind === 'image' ? focalOf(doc) : null,
    }
  })

  // „312 súborov · 1,2 GB“ pod názvom (len keď kolekcia nemá vlastný popis)
  const summary =
    counts && !collectionConfig.admin.description
      ? [filesCount(counts.all, labels.files, i18n.language), formatBytes(bytes, i18n.language)]
          .filter(Boolean)
          .join(' · ')
      : undefined

  return (
    <MediaLibrary
      {...clientProps(props)}
      altField={altField}
      counts={counts}
      items={items}
      labels={labels}
      serverView={serverView}
      summary={summary}
    />
  )
}
