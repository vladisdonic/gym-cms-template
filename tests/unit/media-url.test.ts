import { describe, expect, it } from 'vitest'

import { imageSizeName } from '@/collections/Media'
import { ADMIN_THUMBNAIL_SIZE, adminThumbnailURL, mediaFileURL } from '@/plugins/mediaFileUrl'

const R2 = 'https://pub-x.r2.dev'

const photo = {
  filename: 'sparing.jpg',
  mimeType: 'image/jpeg',
  sizes: { w480webp: { filename: 'sparing-480x320.webp' } },
}

describe('adresy médií', () => {
  it('náhľad adminu je existujúca veľkosť 480 webp', () => {
    expect(ADMIN_THUMBNAIL_SIZE).toBe(imageSizeName(480, 'webp'))
  })

  it('s R2 ide náhľad priamo z R2, nie cez /api/media/file (na Verceli 500)', () => {
    expect(adminThumbnailURL(photo, R2)).toBe(`${R2}/sparing-480x320.webp`)
    expect(adminThumbnailURL({ ...photo, prefix: 'foto' }, R2)).toBe(
      `${R2}/foto/sparing-480x320.webp`,
    )
  })

  it('nahraný alebo nahradený súbor leží v priečinku prefix/_objectKey', () => {
    // Tvar dokumentu z produkcie: nahradený poster má `_objectKey`, `prefix` je prázdny.
    const poster = {
      filename: 'hero-video-poster-1.jpg',
      mimeType: 'image/jpeg',
      prefix: '',
      _objectKey: '857cc2d5-47ef-4f25-b2c3-1540a54a2a55',
      sizes: { w480webp: { filename: 'hero-video-poster-1-480x270.webp' } },
    }
    expect(adminThumbnailURL(poster, R2)).toBe(
      `${R2}/857cc2d5-47ef-4f25-b2c3-1540a54a2a55/hero-video-poster-1-480x270.webp`,
    )
    expect(adminThumbnailURL({ ...poster, prefix: 'foto', sizes: {} }, R2)).toBe(
      `${R2}/foto/857cc2d5-47ef-4f25-b2c3-1540a54a2a55/hero-video-poster-1.jpg`,
    )
  })

  it('bez R2 (lokálne) cez Payload /api/media/file', () => {
    expect(adminThumbnailURL(photo, null)).toBe('/api/media/file/sparing-480x320.webp')
    expect(mediaFileURL({ filename: 'a b.jpg' }, null)).toBe('/api/media/file/a%20b.jpg')
  })

  it('malý obrázok bez veľkosti 480 → originál; video bez náhľadu', () => {
    expect(adminThumbnailURL({ filename: 'logo.png', mimeType: 'image/png', sizes: {} }, R2)).toBe(
      `${R2}/logo.png`,
    )
    expect(adminThumbnailURL({ filename: 'hero.mp4', mimeType: 'video/mp4' }, R2)).toBeNull()
  })

  it('rovnaká adresa ako generateFileURL storage pluginu', () => {
    expect(mediaFileURL({ filename: 'x.jpg', prefix: null }, R2)).toBe(`${R2}/x.jpg`)
  })
})
