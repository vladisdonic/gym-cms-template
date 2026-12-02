import { documentBlocks, kitEdit } from '@gym-cms/admin-kit'
import type { CollectionConfig } from 'payload'

import { publishedOrAuthenticated, authenticated } from '@/access'
import { PAGE_BLOCK_SLUGS } from '@/blocks/page'
import { seo } from '@/fields/seo'
import { slug } from '@/fields/slug'
import { revalidateSiteAfterChange, revalidateSiteAfterDelete } from '@/hooks/revalidateSite'
import { ADMIN } from '@/lib/copy'
import { isReservedSlug } from '@/lib/pages'
import { previewUrl } from '@/lib/preview'

/**
 * Landing stránky z blokov (B1, spec docs/specs/2026-11-15-page-builder.md). Verejná URL
 * `/<slug>`; úvod, Tréningy, Prvý tréning a Blog ostávajú globaly.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Stránka', plural: 'Stránky' },
  admin: {
    group: ADMIN.groups.pages,
    useAsTitle: 'title',
    description: 'Landing stránky poskladané z blokov, napr. letný kemp alebo nábor.',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    preview: (doc) => previewUrl(doc.slug, 'landing'),
    // Živý náhľad zapína admin kit (`livePreview` v payload.config.ts), obnoví sa po autosave.
    // Zoznam číta len stĺpce, nie bloky stránky (`layout`).
    enableListViewSelectAPI: true,
  },
  access: {
    read: publishedOrAuthenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  // Odkazy na stránku (tlačidlá, kapitoly, text) potrebujú len slug a stav, nie celý `layout`.
  defaultPopulate: { title: true, slug: true, _status: true },
  versions: {
    drafts: { autosave: { interval: 800 }, schedulePublish: false },
    maxPerDoc: 25,
  },
  hooks: {
    // Revalidujú celý web (`/` layout) → pokryjú aj zmenu slugu a odkazy na stránku.
    afterChange: [revalidateSiteAfterChange],
    afterDelete: [revalidateSiteAfterDelete],
  },
  fields: [
    {
      name: 'title',
      label: 'Názov stránky',
      type: 'text',
      required: true,
      admin: { description: 'Zobrazí sa v adminovi a ako titulok v prehliadači, ak nie je SEO.' },
    },
    slug(
      'title',
      'sidebar',
      (value) =>
        typeof value === 'string' && isReservedSlug(value)
          ? 'Táto adresa je obsadená stránkou webu alebo starou URL. Zvoľ iný slug.'
          : true,
      '',
    ),
    // Bloky ako dokument (admin kit): zbalený riadok = náhľad, formulár po kliknutí.
    documentBlocks({
      name: 'layout',
      label: 'Obsah stránky',
      type: 'blocks',
      required: true,
      minRows: 1,
      blocks: [],
      blockReferences: PAGE_BLOCK_SLUGS,
      // Nová stránka nezačína od prázdna: hlavička a text na vyplnenie.
      defaultValue: [{ blockType: 'pageHeader' }, { blockType: 'text' }],
      labels: { singular: 'Blok', plural: 'Bloky' },
      admin: {
        description:
          'Stránka sa skladá z blokov zhora nadol. Blok otvoríš kliknutím, pridáš tlačidlom „+ Blok“, poradie zmeníš ťahaním.',
      },
    }),
    seo({ sidebar: true }),
    // Kto upravil.
    kitEdit.updatedByField(),
  ],
}
