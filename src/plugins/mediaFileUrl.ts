/**
 * Adresy súborov médií bez závislosti na env a storage pluginu (→ unit testy).
 * S R2 (`base` = `R2_PUBLIC_URL`) ide súbor priamo z R2, bez R2 cez Payload `/api/media/file`.
 */

/** Veľkosť, ktorú admin ukazuje ako náhľad (`imageSizeName(480, 'webp')` v Media). */
export const ADMIN_THUMBNAIL_SIZE = 'w480webp'

export const mediaFileURL = (
  { filename, prefix }: { filename: string; prefix?: string | null },
  base: string | null,
): string =>
  base
    ? [base, prefix, filename].filter(Boolean).join('/')
    : `/api/media/file/${encodeURIComponent(filename)}`

type MediaDoc = {
  filename?: unknown
  mimeType?: unknown
  prefix?: unknown
  _objectKey?: unknown
  sizes?: Record<string, { filename?: string | null } | null | undefined> | null
}

const segment = (v: unknown): string => (typeof v === 'string' ? v.replace(/^\/+|\/+$/g, '') : '')

/**
 * Priečinok súboru v R2 = `prefix` + `_objectKey` (cloud-storage plugin pri každom nahratí
 * dá súboru vlastný `_objectKey`, `buildPrefixWithObjectKey`). Staršie súbory ho majú prázdny.
 */
const objectFolder = (doc: MediaDoc): string | null =>
  [segment(doc.prefix), segment(doc._objectKey)].filter(Boolean).join('/') || null

/**
 * `upload.adminThumbnail` pre Médiá. Payload pri názve veľkosti (string) skladá
 * `thumbnailURL` vždy ako `/api/media/file/…`, aj keď súbory sú len v R2 (na Verceli 500
 * a v admine ikona namiesto náhľadu). Preto adresu skladáme rovnako ako `generateFileURL`
 * (vrátane priečinka `_objectKey`, inak má každý nový alebo nahradený súbor náhľad 404).
 * Malý obrázok bez veľkosti 480 → originál; video a iné súbory → bez náhľadu.
 */
export const adminThumbnailURL = (doc: MediaDoc, base: string | null): string | null => {
  const prefix = objectFolder(doc)
  const size = doc.sizes?.[ADMIN_THUMBNAIL_SIZE]?.filename
  if (size) return mediaFileURL({ filename: size, prefix }, base)
  const isImage = typeof doc.mimeType === 'string' && doc.mimeType.startsWith('image/')
  if (isImage && typeof doc.filename === 'string' && doc.filename) {
    return mediaFileURL({ filename: doc.filename, prefix }, base)
  }
  return null
}
