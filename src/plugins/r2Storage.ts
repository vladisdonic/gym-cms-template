import { s3Storage } from '@payloadcms/storage-s3'

import { mediaFileURL } from './mediaFileUrl'

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET,
  R2_PUBLIC_URL = '',
} = process.env

/** R2 je aktívne, len keď sú vyplnené všetky R2_* premenné; inak Payload ukladá lokálne do /media. */
export const r2Enabled = Boolean(
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET && R2_PUBLIC_URL,
)

const publicBase = R2_PUBLIC_URL.replace(/\/+$/, '')

/** Základ verejných adries médií: R2 (`R2_PUBLIC_URL`), bez R2 `null` = `/api/media/file`. */
export const mediaBase: string | null = r2Enabled ? publicBase : null

/**
 * Cloudflare R2 cez S3 API:
 * - súbory sa servírujú priamo z R2 (`R2_PUBLIC_URL`), nie cez Vercel,
 * - `clientUploads` obíde limit 4,5 MB tela požiadavky na Verceli (upload ide z prehliadača rovno do R2),
 * - `alwaysInsertFields`: pole `_objectKey` je v schéme aj bez R2 (lokálne, CI), takže migrácie
 *   sedia so schémou na Verceli, kde je R2 zapnuté.
 */
export const r2Storage = s3Storage({
  enabled: r2Enabled,
  alwaysInsertFields: true,
  clientUploads: true,
  collections: {
    media: {
      disablePayloadAccessControl: true,
      generateFileURL: ({ filename, prefix }) => mediaFileURL({ filename, prefix }, publicBase),
    },
  },
  bucket: R2_BUCKET ?? '',
  config: {
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID ?? '',
      secretAccessKey: R2_SECRET_ACCESS_KEY ?? '',
    },
  },
})
