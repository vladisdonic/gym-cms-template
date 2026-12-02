import type { Config, Endpoint, PayloadRequest } from 'payload'
import sharp from 'sharp'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MEDIA_MIME_TYPES } from '@/collections/Media'
import { ARCHIVE_MAX_EDGE, applyArchiveTone } from '@/hooks/archivePhoto'
import { revalidateMediaAfterChange } from '@/hooks/revalidateSite'
import { guardSignedUploads, mimeAllowed, SIGNED_URL_PATH } from '@/plugins/uploadGuard'

const revalidatePath = vi.hoisted(() => vi.fn())
vi.mock('next/cache', () => ({ revalidatePath }))

const req = { payload: { logger: { warn: vi.fn() } } } as unknown as PayloadRequest

const afterChange = (operation: 'create' | 'update', context = {}) =>
  revalidateMediaAfterChange({
    collection: {} as never,
    context,
    data: {},
    doc: { id: 1 },
    operation,
    previousDoc: {},
    req,
  })

describe('nahrávanie médií', () => {
  beforeEach(() => revalidatePath.mockClear())

  it('nové médium web nerevaliduje, úprava áno, seed nikdy', () => {
    afterChange('create')
    expect(revalidatePath).not.toHaveBeenCalled()
    afterChange('update')
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout')
    revalidatePath.mockClear()
    afterChange('update', { disableRevalidate: true })
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('len formáty, z ktorých vzniknú veľkosti alebo ich prehliadač zobrazí (nie HEIC)', () => {
    expect(MEDIA_MIME_TYPES).toEqual(
      expect.arrayContaining(['image/jpeg', 'image/png', 'image/webp', 'video/mp4']),
    )
    expect(MEDIA_MIME_TYPES).not.toContain('image/*')
    expect(MEDIA_MIME_TYPES).not.toContain('image/heic')
    // TIFF: sharp z neho spraví veľkosti, web ukazuje webp/avif
    expect(MEDIA_MIME_TYPES).toContain('image/tiff')
  })

  it('typ súboru podľa mimeTypes kolekcie, aj so vzorom a parametrami', () => {
    expect(mimeAllowed('image/jpeg', MEDIA_MIME_TYPES)).toBe(true)
    expect(mimeAllowed('IMAGE/PNG; foo=bar', MEDIA_MIME_TYPES)).toBe(true)
    expect(mimeAllowed('image/heic', MEDIA_MIME_TYPES)).toBe(false)
    expect(mimeAllowed('image/heic', ['image/*'])).toBe(true)
    expect(mimeAllowed('', MEDIA_MIME_TYPES)).toBe(false)
    expect(mimeAllowed(undefined, MEDIA_MIME_TYPES)).toBe(false)
  })

  it('podpis priameho uploadu do R2 odmietne nepovolený typ skôr, než súbor odíde', async () => {
    const original = vi.fn(async (r: PayloadRequest) => Response.json(await r.json!()))
    const other: Endpoint = { path: '/iny', method: 'post', handler: vi.fn() }
    const config = await guardSignedUploads('Zlý typ')({
      endpoints: [{ path: SIGNED_URL_PATH, method: 'post', handler: original }, other],
    } as Config)
    const [signed, untouched] = config.endpoints ?? []
    expect(untouched).toBe(other)

    const request = (mimeType: string) =>
      ({
        json: async () => ({ collectionSlug: 'media', mimeType }),
        payload: {
          collections: { media: { config: { upload: { mimeTypes: MEDIA_MIME_TYPES } } } },
        },
      }) as unknown as PayloadRequest

    await expect(signed.handler(request('image/heic'))).rejects.toThrow('Zlý typ')
    expect(original).not.toHaveBeenCalled()

    // povolený typ: pôvodný handler dostane to isté telo (dá sa prečítať znova)
    const res = await signed.handler(request('image/jpeg'))
    expect(await res.json()).toEqual({ collectionSlug: 'media', mimeType: 'image/jpeg' })
  })

  it('archívny tón: JPEG ostane JPEG, čiernobiely, s rovnakými rozmermi', async () => {
    const color = await sharp({
      create: { width: 64, height: 48, channels: 3, background: { r: 200, g: 40, b: 40 } },
    })
      .jpeg()
      .toBuffer()
    const out = await applyArchiveTone(color, 'image/jpeg')
    const meta = await sharp(out).metadata()
    expect(meta).toMatchObject({ format: 'jpeg', width: 64, height: 48 })
    const { channels } = await sharp(out).stats()
    // šedá = všetky kanály rovnaké (dekodér môže vrátiť 1 alebo 3 kanály)
    expect(new Set(channels.map((c) => Math.round(c.mean))).size).toBe(1)
  })

  it('archívny tón zmenší veľkú fotku na ARCHIVE_MAX_EDGE (OG obrázok), malú nezväčší', async () => {
    const photo = (width: number, height: number) =>
      sharp({ create: { width, height, channels: 3, background: '#888' } })
        .jpeg()
        .toBuffer()
    const big = await sharp(
      await applyArchiveTone(await photo(3000, 4000), 'image/jpeg'),
    ).metadata()
    expect([big.width, big.height]).toEqual([1920, ARCHIVE_MAX_EDGE])
    const small = await sharp(
      await applyArchiveTone(await photo(800, 600), 'image/jpeg'),
    ).metadata()
    expect([small.width, small.height]).toEqual([800, 600])
  })
})
