import {
  kitEdit,
  dateCell,
  personCell,
  pillCell,
  type PillColor,
  titleCell,
  toggleCell,
} from '@gym-cms/admin-kit'
import type { CollectionConfig } from 'payload'

import { publishedOrAuthenticated, authenticated } from '@/access'
import { imageRef } from '@/fields/imageRef'
import { postEditor } from '@/fields/richText'
import { seo } from '@/fields/seo'
import { slug } from '@/fields/slug'
import { revalidateSiteAfterChange, revalidateSiteAfterDelete } from '@/hooks/revalidateSite'
import { ADMIN } from '@/lib/copy'
import { TIME_ZONE } from '@/lib/schedule'
import { previewUrl } from '@/lib/preview'

/** Kategórie blogu; labely sú texty štítkov a filtrov. */
export const POST_CATEGORIES = [
  { label: 'Zápasy', value: 'zapasy' },
  { label: 'Turnaj', value: 'turnaj' },
  { label: 'Tréning', value: 'trening' },
  { label: 'Klub', value: 'klub' },
] as const

/** Farby štítkov kategórií v admine. */
export const POST_CATEGORY_COLORS = {
  zapasy: 'purple',
  turnaj: 'amber',
  trening: 'blue',
  klub: 'green',
} satisfies Record<(typeof POST_CATEGORIES)[number]['value'], PillColor>

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Článok', plural: 'Články' },
  admin: {
    group: ADMIN.groups.content,
    useAsTitle: 'title',
    description: ADMIN.listDescriptions.posts,
    // Ako návrh : názov s náhľadom, stav, kategória, autor, dátum
    defaultColumns: ['title', '_status', 'category', 'author', 'publishedAt', 'featured'],
    // Tlačidlo „Náhľad“: /next/preview zapne draftMode prihlásenému používateľovi.
    // Len konfigurácia adminu — DB schému nemení.
    preview: (doc) => previewUrl(doc.slug),
    // Živý náhľad zapína admin kit (`livePreview` v payload.config.ts), obnoví sa po autosave.
    // Zoznam číta len stĺpce, nie text článku (Payload by inak poslal do prehliadača celé
    // dokumenty). Polia kariet galérie doplní admin kit do `forceSelect`.
    enableListViewSelectAPI: true,
  },
  defaultSort: '-publishedAt',
  access: {
    read: publishedOrAuthenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  versions: {
    // autosave: koncept sa ukladá počas písania, aby ho živý náhľad hneď ukázal.
    drafts: { autosave: { interval: 800 }, schedulePublish: false },
    maxPerDoc: 25,
  },
  hooks: {
    afterChange: [revalidateSiteAfterChange],
    afterDelete: [revalidateSiteAfterDelete],
  },
  // Režim písania (admin kit, edit.writing): titulok, úvodný odstavec a text v stĺpci 680 px,
  // ostatné polia v bočnom paneli. Polia v tabs bez `name` sú v DB na najvyššej úrovni,
  // presun z tabu schému nemení.
  fields: [
    {
      name: 'title',
      label: 'Titulok',
      type: 'text',
      required: true,
      admin: { components: { Cell: titleCell({ imagePath: 'cover.image' }) } },
    },
    {
      name: 'lead',
      label: 'Úvodný odstavec článku',
      type: 'textarea',
      admin: { description: 'Prázdne = rovnaký ako perex.' },
    },
    { name: 'content', label: 'Text článku', type: 'richText', editor: postEditor },
    slug('title', 'sidebar', undefined, 'blog/'),
    {
      name: 'category',
      label: 'Kategória',
      type: 'select',
      required: true,
      options: [...POST_CATEGORIES],
      admin: {
        position: 'sidebar',
        components: { Cell: pillCell({ colors: POST_CATEGORY_COLORS, editable: true }) },
      },
    },
    {
      name: 'publishedAt',
      label: 'Dátum',
      type: 'date',
      required: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'd. M. yyyy' },
        description: 'Podľa neho sa články radia.',
        components: { Cell: dateCell({ timeZone: TIME_ZONE, editable: true }) },
      },
    },
    {
      name: 'featured',
      label: 'Hlavný článok',
      type: 'checkbox',
      admin: {
        className: 'kit-switch',
        position: 'sidebar',
        description: 'Zobrazí sa veľký hore na blogu (ak nie je vybraný iný v Stránke Blog).',
        components: { Cell: toggleCell({ editable: true }) },
      },
    },
    {
      ...imageRef({ name: 'cover', label: 'Úvodná fotka', required: true }),
      admin: { position: 'sidebar' },
    },
    {
      name: 'excerpt',
      label: 'Perex',
      type: 'textarea',
      required: true,
      admin: { position: 'sidebar', description: 'Krátky text na karte v zozname článkov.' },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'O článku',
          fields: [
            {
              name: 'tags',
              label: 'Štítky',
              type: 'array',
              labels: { singular: 'Štítok', plural: 'Štítky' },
              fields: [{ name: 'label', label: 'Text', type: 'text', required: true }],
            },
            {
              name: 'dateLabel',
              label: 'Text namiesto dátumu',
              type: 'text',
              admin: { description: 'Napr. „Každý mesiac“, „Pre začiatočníkov“. Prázdne = dátum.' },
            },
            {
              type: 'row',
              fields: [
                { name: 'event', label: 'Podujatie', type: 'text' },
                { name: 'location', label: 'Miesto', type: 'text' },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'author',
                  label: 'Autor',
                  type: 'text',
                  admin: { components: { Cell: personCell() } },
                },
                {
                  name: 'readingTimeOverride',
                  label: 'Čas čítania (minúty)',
                  type: 'number',
                  min: 1,
                  admin: { description: 'Prázdne = vypočíta sa z textu.' },
                },
              ],
            },
          ],
        },
      ],
    },
    // SEO v paneli dokumentu na záložke SEO (admin kit, panel.seo); tab bez mena aj sidebar
    // sú v DB na najvyššej úrovni → presun schému nemení.
    seo({ sidebar: true }),
    // Kto upravil: nastaví hook kitu, v admine riadok „Upravil“ a autor pri verzii.
    kitEdit.updatedByField(),
  ],
}
