import { toggleCell } from '@gym-cms/admin-kit'
import type { CollectionConfig, ImageSize } from 'payload'

import { contentAccess } from '@/access'
import { archivePhoto } from '@/hooks/archivePhoto'
import { revalidateMediaAfterChange, revalidateSiteAfterDelete } from '@/hooks/revalidateSite'
import { ADMIN } from '@/lib/copy'
import { adminThumbnailURL } from '@/plugins/mediaFileUrl'
import { mediaBase } from '@/plugins/r2Storage'

/** Šírky pre `srcset`. Veľkosť väčšia než originál sa negeneruje. */
export const IMAGE_WIDTHS = [480, 800, 1200, 1600, 1920] as const
export const IMAGE_FORMATS = ['webp', 'avif'] as const

/** Názov veľkosti, napr. `w800webp`. */
export const imageSizeName = (width: number, format: (typeof IMAGE_FORMATS)[number]) =>
  `w${width}${format}`

const imageSizes: ImageSize[] = IMAGE_WIDTHS.flatMap((width) =>
  IMAGE_FORMATS.map((format): ImageSize => ({
    name: imageSizeName(width, format),
    width,
    formatOptions: {
      format,
      options: format === 'avif' ? { quality: 55, effort: 4 } : { quality: 78 },
    },
    admin: { disableGroupBy: true, disableListColumn: true, disableListFilter: true },
  })),
)

/**
 * Formáty, z ktorých Payload (sharp) vie spraviť veľkosti (`canResizeImage`) alebo ich
 * prehliadače zobrazia. Nie `image/*`: HEIC z iPhonu/Macu by prešiel, ale bez veľkostí a
 * v Chrome by fotka na webe aj v admine bola rozbitá. SVG ostáva (logá) — veľkosti nemá, ide
 * originál. S R2 typ stráži už podpis priameho uploadu (`r2Storage.ts`).
 */
export const MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/tiff',
  'image/svg+xml',
  'video/mp4',
  'video/webm',
]

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Médium', plural: 'Médiá' },
  admin: {
    group: ADMIN.groups.content,
    defaultColumns: ['filename', 'alt', 'archiveTone', 'updatedAt'],
    // Knižnica médií je mriežka — 10 dlaždíc na stránku je málo.
    pagination: { defaultLimit: 48, limits: [24, 48, 96] },
    // Zoznam číta len stĺpce, nie všetky veľkosti s metadátami; dlaždice si polia dočíta kit.
    enableListViewSelectAPI: true,
  },
  // Adresy súboru a náhľadu (`generateFileURL`, `adminThumbnail`) sa skladajú z názvu súboru
  // a priečinka v R2 — pri dotaze so `select` (zoznam, kit) by bez nich boli zlé (404).
  forceSelect: { filename: true, mimeType: true, prefix: true, _objectKey: true },
  access: contentAccess,
  hooks: {
    beforeOperation: [archivePhoto],
    afterChange: [revalidateMediaAfterChange],
    afterDelete: [revalidateSiteAfterDelete],
  },
  upload: {
    mimeTypes: MEDIA_MIME_TYPES,
    imageSizes,
    // Funkcia, nie názov veľkosti: pri názve Payload skladá /api/media/file/…, ktoré s R2
    // na Verceli neexistuje (náhľady v admine boli len ikony). `mediaFileUrl.ts`.
    adminThumbnail: ({ doc }) => adminThumbnailURL(doc, mediaBase),
    focalPoint: false,
    crop: false,
  },
  fields: [
    { name: 'alt', type: 'text', label: 'Alternatívny text', required: true },
    { name: 'caption', type: 'text', label: 'Popiska' },
    {
      name: 'archiveTone',
      type: 'checkbox',
      label: 'Upraviť do archívneho tónu (čiernobielo)',
      defaultValue: true,
      admin: {
        description:
          'Pri nahratí fotky ju web prevedie na čiernobielu so zjemneným kontrastom a zmenší na najviac 2560 px. Vypni pre logá a už upravené fotky.',
        components: { Cell: toggleCell() },
      },
    },
  ],
}
