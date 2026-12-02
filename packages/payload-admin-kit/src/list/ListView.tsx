import type {
  CollectionSlug,
  ListViewClientProps,
  ListViewServerPropsOnly,
  Payload,
  TypedUser,
} from 'payload'
import { formatAdminURL } from 'payload/shared'

import { fieldAt, imageSrc, optionLabel, relationId, valueAt } from '../cells/shared'
import { docStatus } from '../cells/status'
import { translate } from '../shared/text'
import { clientProps, docPath, formatDate, gallerySelect } from './model'
import { ListViewSwitch } from './ListViewSwitch'
import { peekSelect, resolveFilterFields, resolvePeekFields } from './peekFields'
import type { BulkConfig } from './BulkActions'
import type { PeekConfig } from './Peek'
import { serverListView } from './serverView'
import type { GalleryItem, ListKitProps, StatusCounts } from './types'

type Props = ListViewClientProps & ListViewServerPropsOnly & { kit: ListKitProps }

type Doc = Record<string, unknown>

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined

/**
 * Polia uploadu pre náhľad karty: url a thumbnailURL Payload skladá z filename a sizes — bez nich
 * by boli null; pri cloud storage aj z priečinka `prefix`/`_objectKey` (bez neho nový súbor
 * → 404). Polia, ktoré kolekcia nemá, Payload v `select` ignoruje.
 */
const IMAGE_SELECT = {
  filename: true,
  mimeType: true,
  sizes: true,
  thumbnailURL: true,
  url: true,
  prefix: true,
  _objectKey: true,
} as const

/**
 * Polia kariet aktuálnej strany jedným dotazom (s oprávneniami prihláseného), obrázok rovno
 * načítaný. Zoznam Payloadu môže mať len stĺpce tabuľky (`enableListViewSelectAPI`), karta
 * potrebuje aj perex či obrázok. Rovnaký režim ako zoznam: najnovší koncept.
 */
const loadGallery = async (
  payload: Payload,
  user: TypedUser | null | undefined,
  collection: string,
  ids: Array<number | string>,
  select: Record<string, true>,
  imageCollection: string | undefined,
): Promise<Map<string, Doc>> => {
  if (ids.length === 0) return new Map()
  try {
    const { docs } = await payload.find({
      collection: collection as CollectionSlug,
      where: { id: { in: ids } },
      select,
      draft: true,
      depth: imageCollection ? 1 : 0,
      ...(imageCollection ? { populate: { [imageCollection]: IMAGE_SELECT } } : {}),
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
 * Počty pre filtre stavu v rovnakom režime ako zoznam: najnovšia verzia dokumentu (to číta
 * `find` s `draft: true`) = jej stav. Rovno COUNT nad verziami (`find` s `limit: 1` robil
 * COUNT aj SELECT); „Všetky“ = súčet, každá verzia je publikovaná alebo koncept. Dokumenty
 * v koši sa ako v zozname nepočítajú. Prístup ide cez `readVersions` (predvolene prihlásený),
 * nie `read` — pri kolekcii, kde sa líšia, by sa počty mohli od zoznamu odlišovať.
 */
const loadCounts = async (
  payload: Payload,
  user: TypedUser | null | undefined,
  collection: string,
  trash: boolean,
): Promise<StatusCounts> => {
  const count = async (status: 'published' | 'draft') => {
    const { totalDocs } = await payload.countVersions({
      collection: collection as CollectionSlug,
      where: {
        and: [
          { latest: { equals: true } },
          { 'version._status': { equals: status } },
          ...(trash ? [{ 'version.deletedAt': { exists: false } }] : []),
        ],
      },
      overrideAccess: false,
      user,
    })
    return totalDocs
  }
  try {
    const [published, draft] = await Promise.all([count('published'), count('draft')])
    return { all: published + draft, published, draft }
  } catch {
    return null
  }
}

/**
 * Zoznam kitu. Obalí List view Payloadu: v režime
 * tabuľky je to `DefaultListView` (hromadné akcie, stĺpce) s akciami riadku, v režime galérie
 * dostane namiesto tabuľky mriežku kariet. Kolekcia bez galérie má len tabuľku a server
 * nenačíta karty ani počty. Hľadanie, filtre a stránkovanie ostávajú Payloadu — pri zmene
 * dotazu sa tento komponent vykreslí na serveri znova s novými dokumentmi.
 */
export async function ListView(props: Props) {
  const { collectionConfig, data, i18n, kit, payload, user } = props
  const { gallery, labels, statusLabels } = kit
  const slug = collectionConfig.slug
  const pluralLabel = translate(collectionConfig.labels.plural, i18n)
  const titleField = collectionConfig.admin.useAsTitle ?? 'id'
  const docs = (data?.docs ?? []) as Doc[]
  const titles = Object.fromEntries(
    docs.flatMap((doc) => {
      const value = valueAt(doc, titleField)
      return typeof value === 'string' || typeof value === 'number'
        ? [[String(doc.id), String(value)]]
        : []
    }),
  )
  const statuses = Object.fromEntries(
    docs.flatMap((doc) => {
      const status = docStatus(doc)
      return status ? [[String(doc.id), status]] : []
    }),
  )
  const useAsTitle = (relSlug: string) =>
    payload.collections[relSlug as CollectionSlug]?.config.admin.useAsTitle
  const timeZone = kit.timeZone ?? gallery?.timeZone
  const filterFields = resolveFilterFields(collectionConfig.flattenedFields, {
    i18n,
    useAsTitle,
    status: collectionConfig.versions?.drafts
      ? { label: labels.status, published: statusLabels.published, draft: statusLabels.draft }
      : undefined,
  })
  const bulkCategory = kit.workspace.bulk?.category
    ? resolvePeekFields(collectionConfig.flattenedFields, [kit.workspace.bulk.category], {
        i18n,
        useAsTitle,
        timeZone,
      })[0]
    : undefined
  const bulk: BulkConfig = {
    ...(bulkCategory?.kind === 'select' ? { category: bulkCategory } : {}),
    duplicate: Boolean(kit.workspace.bulk?.duplicate),
  }
  const sortDefault = collectionConfig.defaultSort
  const reorder = kit.workspace.reorder
    ? {
        field: kit.workspace.reorder,
        ...(typeof sortDefault === 'string' ? { defaultSort: sortDefault } : {}),
      }
    : undefined
  const peekNames = kit.workspace.peek ?? []
  const peek: PeekConfig = {
    fields: resolvePeekFields(collectionConfig.flattenedFields, peekNames, {
      i18n,
      useAsTitle,
      timeZone,
    }),
    select: Object.keys(
      peekSelect([
        ...peekNames,
        titleField,
        gallery?.image,
        collectionConfig.versions?.drafts ? '_status' : undefined,
      ]),
    ),
    titleField,
    imagePath: gallery?.image,
  }

  // Spoločné pre tabuľku aj galériu; líšia sa len dáta galérie.
  const common = {
    ...clientProps(props),
    labels,
    pluralLabel,
    statusLabels,
    titles,
    peek,
    statuses,
    filterFields,
    timeZone,
    views: kit.workspace.views ?? [],
    bulk,
    reorder,
  }

  if (!gallery) {
    return (
      <ListViewSwitch {...common} counts={null} gallery={false} items={[]} serverView="table" />
    )
  }

  const fields = collectionConfig.flattenedFields

  const imageField = gallery.image ? fieldAt(fields, gallery.image) : undefined
  const imageCollection =
    imageField && 'relationTo' in imageField && typeof imageField.relationTo === 'string'
      ? imageField.relationTo
      : undefined
  const drafts = Boolean(collectionConfig.versions?.drafts)
  const ids = docs.map((doc) => relationId(doc.id)).filter((id) => id !== undefined)

  // Tabuľka (voľba v cookie) karty nepotrebuje; počty len v galérii alebo pri záložkách
  // pohľadov (stavové záložky ich ukazujú) → bez dotazov navyše.
  const serverView = await serverListView(slug, gallery.defaultView ?? 'gallery')
  const isGallery = serverView === 'gallery'
  const wantsCounts = drafts && (isGallery || (kit.workspace.views ?? []).length > 0)
  const [loaded, counts] = await Promise.all([
    isGallery
      ? loadGallery(
          payload,
          user,
          slug,
          ids,
          gallerySelect(gallery, { useAsTitle: titleField, drafts }),
          imageCollection,
        )
      : new Map<string, Doc>(),
    wantsCounts ? loadCounts(payload, user, slug, Boolean(collectionConfig.trash)) : null,
  ])

  const categoryField = gallery.category ? fieldAt(fields, gallery.category) : undefined
  const adminRoute = payload.config.routes.admin

  const items: GalleryItem[] = (isGallery ? docs : []).map((row) => {
    const id = String(row.id)
    // Stav riadku (`_displayStatus` dopĺňa zoznam Payloadu) má prednosť pred dočítaným.
    const doc = { ...loaded.get(id), ...row }
    const categoryValue = gallery.category ? valueAt(doc, gallery.category) : undefined
    const category = (Array.isArray(categoryValue) ? categoryValue : [categoryValue])
      .filter((v): v is string => typeof v === 'string' && v !== '')
      .map((v) => optionLabel(categoryField, v, i18n))
      .join(', ')
    const title = valueAt(doc, titleField)
    return {
      id,
      title: text(title) ?? (typeof title === 'number' ? String(title) : id),
      href: formatAdminURL({
        adminRoute,
        path: `/collections/${slug}/${encodeURIComponent(id)}`,
      }),
      status: docStatus(doc),
      category: category || undefined,
      date: gallery.date
        ? formatDate(valueAt(doc, gallery.date), i18n.language, gallery.timeZone) || undefined
        : undefined,
      excerpt: gallery.excerpt ? text(valueAt(doc, gallery.excerpt)) : undefined,
      author: gallery.author ? text(valueAt(doc, gallery.author)) : undefined,
      url: gallery.url ? docPath(valueAt(doc, gallery.url.field), gallery.url.prefix) : undefined,
      image: gallery.image ? imageSrc(valueAt(loaded.get(id), gallery.image)) : undefined,
    }
  })

  return (
    <ListViewSwitch
      {...common}
      counts={counts}
      dateField={gallery.date}
      gallery
      items={items}
      serverView={serverView}
    />
  )
}
