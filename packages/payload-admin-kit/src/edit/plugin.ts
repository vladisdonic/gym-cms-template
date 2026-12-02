import type { CollectionConfig, Config, Field, UIField } from 'payload'

import type { DocStatusKitProps } from './DocStatus'
import type { DocCoverKitProps } from './DocCover'
import type { DocTitleKitProps } from './DocTitle'
import type { DocumentPanelKitProps } from './DocumentPanel'
import { fieldAt } from './config'
import { defaultEditLabels } from './labels'
import type {
  AdminKitEditLabels,
  AdminKitEditOptions,
  AdminKitWritingOptions,
  AdminKitWritingUrl,
} from './types'
import type { WritingKitProps } from './WritingToggle'

const RSC = '@gym-cms/admin-kit/rsc'

/** Názov `ui` poľa s panelom dokumentu (v DB ani v typoch nie je). */
export const PANEL_FIELD = 'kitDocumentPanel'

/** Triedy polí v režime písania (štýly v `styles/edit.css`). */
export const WRITING_CLASS = {
  title: 'kit-writing__title',
  lead: 'kit-writing__lead',
  content: 'kit-writing__content',
} as const

export const editLabels = (options: AdminKitEditOptions = {}): AdminKitEditLabels => ({
  ...defaultEditLabels,
  ...options.labels,
})

const named = (field: Field): string | undefined =>
  'name' in field && typeof field.name === 'string' ? field.name : undefined

/** Polia stĺpca (titulok, perex, richText) z options; chýbajúce doplní z configu kolekcie. */
export const writingFields = (
  collection: Pick<CollectionConfig, 'admin' | 'fields'>,
  options: AdminKitWritingOptions | true,
): Partial<Record<keyof typeof WRITING_CLASS, string>> => {
  const own = options === true ? {} : options
  const richText = collection.fields.find((f) => f.type === 'richText')
  const content = own.content ?? (richText ? named(richText) : undefined)
  return {
    title: own.title ?? collection.admin?.useAsTitle ?? 'title',
    ...(own.lead ? { lead: own.lead } : {}),
    ...(content ? { content } : {}),
  }
}

const addClass = (field: Field, className: string): Field => {
  const admin = (field.admin ?? {}) as { className?: string }
  const classes = new Set([...(admin.className ?? '').split(/\s+/).filter(Boolean), className])
  return { ...field, admin: { ...field.admin, className: [...classes].join(' ') } } as Field
}

const hasPanel = (panel: AdminKitEditOptions['panel'], slug: string) =>
  !slug.startsWith('payload-') && (Array.isArray(panel) ? panel.includes(slug) : panel === true)

const panelField = (props: DocumentPanelKitProps): UIField => ({
  name: PANEL_FIELD,
  type: 'ui',
  admin: {
    position: 'sidebar',
    disableListColumn: true,
    components: { Field: { path: `${RSC}#DocumentPanel`, clientProps: { kit: props } } },
  },
})

/** Adresa pod titulkom: z options, inak pole `slug` (aj v sidebare alebo v row). */
export const writingUrl = (
  collection: Pick<CollectionConfig, 'fields'>,
  options: AdminKitWritingOptions | true,
): AdminKitWritingUrl | undefined => {
  const own = options === true ? undefined : options.url
  if (own === false) return undefined
  const slug = own?.slug ?? 'slug'
  // slugFieldPayloadu je `row` s poľom slug a zámkom → hľadá sa aj v row/collapsible
  const exists = Boolean(fieldAt(collection.fields, slug))
  return exists ? { ...own, slug } : undefined
}

/** Titulok dokumentu (`DocTitle`): textarea s adresou a časom úpravy pod ním. */
const titleField = (field: Field, props: DocTitleKitProps): Field => {
  if (field.type !== 'text') return field
  const components = field.admin?.components ?? {}
  // Vlastný Field projektu má prednosť.
  if (components.Field) return field
  return {
    ...field,
    admin: {
      ...field.admin,
      components: {
        ...components,
        Field: { path: `${RSC}#DocTitle`, clientProps: { kit: props } },
      },
    },
  } as Field
}

/** Názov `ui` poľa s titulnou fotkou nad titulkom (v DB ani v typoch nie je). */
export const COVER_FIELD = 'kitDocCover'

/** Titulná fotka nad titulkom: `ui` pole s náhľadom skupiny `writing.cover`. */
const coverField = (
  collection: CollectionConfig,
  own: AdminKitWritingOptions | true,
  labels: AdminKitEditLabels,
): UIField | null => {
  const group = own === true ? undefined : own.cover
  if (!group) return null
  const upload = fieldAt(collection.fields, `${group}.image`)
  if (upload?.type !== 'upload') return null
  const kit: DocCoverKitProps = {
    image: `${group}.image`,
    position: `${group}.position`,
    relationTo: typeof upload.relationTo === 'string' ? upload.relationTo : 'media',
    labels: {
      coverEmpty: labels.coverEmpty,
      coverPick: labels.coverPick,
      coverChange: labels.coverChange,
      coverCrop: labels.coverCrop,
      coverCropDone: labels.coverCropDone,
    },
  }
  return {
    name: COVER_FIELD,
    type: 'ui',
    admin: {
      disableListColumn: true,
      components: { Field: { path: `${RSC}#DocCover`, clientProps: { kit } } },
    },
  }
}

/** Režim písania: triedy polí stĺpca a prepínač v lište dokumentu. */
const withWriting = (
  collection: CollectionConfig,
  own: AdminKitWritingOptions | true,
  labels: AdminKitEditLabels,
  domain: string | undefined,
): CollectionConfig => {
  const fields = writingFields(collection, own)
  const url = writingUrl(collection, own)
  const title: DocTitleKitProps = {
    className: WRITING_CLASS.title,
    ...(domain ? { domain } : {}),
    ...(url ? { url } : {}),
    labels: { edited: labels.edited, untitled: labels.untitled },
  }
  const classFor = new Map(
    (Object.keys(fields) as Array<keyof typeof WRITING_CLASS>).map((role) => [
      fields[role] as string,
      WRITING_CLASS[role],
    ]),
  )
  const props: WritingKitProps = { collection: collection.slug, labels }
  const cover = coverField(collection, own, labels)
  const admin = collection.admin ?? {}
  const components = admin.components ?? {}
  const edit = components.edit ?? {}

  return {
    ...collection,
    fields: collection.fields.flatMap((field): Field[] => {
      const name = named(field) ?? ''
      const className = classFor.get(name)
      if (!className) return [field]
      const withClass = addClass(field, className)
      if (name !== fields.title) return [withClass]
      // Titulná fotka je samostatné `ui` pole nad titulkom; pole fotky ostáva na mieste.
      return cover ? [cover, titleField(withClass, title)] : [titleField(withClass, title)]
    }),
    admin: {
      ...admin,
      components: {
        ...components,
        edit: {
          ...edit,
          beforeDocumentControls: [
            ...(edit.beforeDocumentControls ?? []),
            {
              path: `${RSC}#DocVersions`,
              clientProps: { kit: { labels: { versions: labels.versions } } },
            },
            { path: `${RSC}#WritingToggle`, clientProps: { kit: props } },
          ],
        },
      },
    },
  }
}

const hasDrafts = (collection: CollectionConfig) =>
  Boolean(
    collection.versions && typeof collection.versions === 'object' && collection.versions.drafts,
  )

/** Stav v lište dokumentu ako štítok (`edit.Status`), ak ho projekt nemá vlastný. */
const withStatus = (collection: CollectionConfig, props: DocStatusKitProps): CollectionConfig => {
  const admin = collection.admin ?? {}
  const components = admin.components ?? {}
  const edit = components.edit ?? {}
  if (edit.Status) return collection
  return {
    ...collection,
    admin: {
      ...admin,
      components: {
        ...components,
        edit: { ...edit, Status: { path: `${RSC}#DocStatus`, clientProps: { kit: props } } },
      },
    },
  }
}

/**
 * Úprava záznamu (A3):
 * - panel dokumentu (stav, dátumy) ako prvé pole bočného panela (`edit.panel`),
 * - režim písania pre kolekcie v `edit.writing` (triedy polí na najvyššej úrovni,
 *   prepínač ⌘\ v `beforeDocumentControls`, titulok ako nadpis dokumentu `DocTitle`),
 * - stav v lište dokumentu ako štítok pre kolekcie s draftmi (`DocStatus`).
 *
 * Schéma DB sa nemení: pridané pole je `type: 'ui'`, ostatné je `admin.*`.
 */
export const withEdit = (
  config: Config,
  options: AdminKitEditOptions = {},
  domain?: string,
): Config => {
  const writing = options.writing ?? {}
  const labels = editLabels(options)
  const panel = panelField({ labels })
  const status: DocStatusKitProps = {
    labels: { draft: labels.draft, published: labels.published, changed: labels.changed },
  }

  return {
    ...config,
    collections: (config.collections ?? []).map((incoming) => {
      let collection = incoming
      if (hasPanel(options.panel, collection.slug)) {
        collection = { ...collection, fields: [panel, ...collection.fields] }
      }
      if (hasDrafts(collection)) collection = withStatus(collection, status)
      const own = writing[collection.slug]
      if (own) collection = withWriting(collection, own, labels, domain)
      return collection
    }),
  }
}
