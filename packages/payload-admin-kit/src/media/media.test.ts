import type { CollectionConfig, Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { defaultMediaLabels } from './labels'
import { errorMessage, progressPercent } from './upload'
import {
  clampPercent,
  dimensions,
  fileMeta,
  fileType,
  filesCount,
  focalFromPoint,
  focalOf,
  focalStep,
  focalText,
  formatBytes,
  mediaFilterOf,
  mediaKind,
  mediaWhere,
  missingAlt,
  patchMedia,
  previewUrl,
  sizeWidths,
} from './model'
import { withMedia } from './plugin'
import type { MediaItem } from './types'

describe('mediaKind a fileType', () => {
  it('rozlíši obrázok, video a dokument', () => {
    expect(mediaKind('image/jpeg')).toBe('image')
    expect(mediaKind('video/mp4')).toBe('video')
    expect(mediaKind('application/pdf')).toBe('document')
    expect(mediaKind(undefined)).toBe('document')
  })

  it('typ z MIME, inak z prípony', () => {
    expect(fileType('image/jpeg')).toBe('JPG')
    expect(fileType('image/svg+xml')).toBe('SVG')
    expect(fileType('video/mp4')).toBe('MP4')
    expect(fileType('application/vnd.ms-excel', 'cennik.xls')).toBe('XLS')
    expect(fileType(undefined, 'bez-pripony')).toBe('')
  })
})

describe('filtre', () => {
  it('podmienky filtrov', () => {
    expect(mediaWhere('all')).toEqual({})
    expect(mediaWhere('image')).toEqual({ mimeType: { like: 'image/' } })
    expect(mediaWhere('document')).toEqual({ mimeType: { like: 'application/' } })
    // „Bez popisu“ len pre obrázky — videá a dokumenty alt text v knižnici nemajú
    expect(mediaWhere('noAlt', 'popis')).toEqual({
      and: [
        { mimeType: { like: 'image/' } },
        { or: [{ popis: { exists: false } }, { popis: { equals: '' } }] },
      ],
    })
  })

  it('aktívny filter aj v tvare z panela Filtre', () => {
    expect(mediaFilterOf(undefined)).toBe('all')
    expect(mediaFilterOf({})).toBe('all')
    expect(mediaFilterOf(mediaWhere('video'))).toBe('video')
    expect(mediaFilterOf({ or: [{ and: [mediaWhere('image')] }] })).toBe('image')
    expect(mediaFilterOf(mediaWhere('noAlt'))).toBe('noAlt')
    expect(mediaFilterOf({ or: [{ and: [mediaWhere('noAlt')] }] })).toBe('noAlt')
    expect(mediaFilterOf({ filename: { like: 'x' } })).toBeNull()
  })
})

describe('texty', () => {
  it('veľkosť v desiatkovej sústave ako v návrhu', () => {
    expect(formatBytes(6000, 'sk')).toBe('6 kB')
    expect(formatBytes(312_000, 'sk')).toBe('312 kB')
    expect(formatBytes(18_400_000, 'sk')).toBe('18,4 MB')
    expect(formatBytes(1_200_000_000, 'sk')).toBe('1,2 GB')
    expect(formatBytes(512, 'sk')).toBe('512 B')
    expect(formatBytes(null)).toBe('')
  })

  it('počet súborov so slovenským plurálom', () => {
    const words = defaultMediaLabels.files
    expect(filesCount(1, words, 'sk')).toBe('1 súbor')
    expect(filesCount(3, words, 'sk')).toBe('3 súbory')
    expect(filesCount(0, words, 'sk')).toBe('0 súborov')
    expect(filesCount(312, words, 'sk')).toBe('312 súborov')
  })

  it('meta riadok dlaždice', () => {
    expect(fileMeta({ mimeType: 'image/jpeg', width: 4032, height: 3024 }, 'Video')).toBe(
      'JPG · 4032 × 3024',
    )
    expect(fileMeta({ mimeType: 'video/mp4', width: 1920, height: 1080 }, 'Video')).toBe(
      'MP4 · Video',
    )
    expect(dimensions(0, 10)).toBe('')
  })
})

describe('veľkosti obrázka', () => {
  const doc = {
    url: '/orig.jpg',
    sizes: {
      w480webp: { url: '/480.webp', width: 480 },
      w480avif: { url: '/480.avif', width: 480 },
      w800webp: { url: '/800.webp', width: 800 },
      w1920webp: { url: null, width: null },
    },
  }

  it('šírky bez duplicít a bez nevygenerovaných', () => {
    expect(sizeWidths(doc.sizes)).toEqual([480, 800])
    expect(sizeWidths(undefined)).toEqual([])
  })

  it('náhľad detailu = najmenšia veľkosť aspoň 640 px, inak originál', () => {
    expect(previewUrl(doc)).toBe('/800.webp')
    expect(previewUrl({ url: '/orig.jpg', sizes: { a: { url: '/a', width: 300 } } })).toBe(
      '/orig.jpg',
    )
  })
})

describe('bod záujmu', () => {
  it('z polohy ukazovateľa, orezaný na 0–100', () => {
    const rect = { left: 100, top: 50, width: 200, height: 100 }
    expect(focalFromPoint(rect, 150, 75)).toEqual({ x: 25, y: 25 })
    expect(focalFromPoint(rect, 0, 500)).toEqual({ x: 0, y: 100 })
    expect(clampPercent(Number.NaN)).toBe(50)
  })

  it('šípky po 1 %, so Shiftom po 10 %', () => {
    expect(focalStep('ArrowLeft', false)).toEqual([-1, 0])
    expect(focalStep('ArrowDown', true)).toEqual([0, 10])
    expect(focalStep('Enter', false)).toBeNull()
  })

  it('uložená hodnota alebo stred', () => {
    expect(focalOf({ focalX: 62.4, focalY: 38 })).toEqual({ x: 62, y: 38 })
    expect(focalOf({})).toEqual({ x: 50, y: 50 })
    expect(focalText('{x} % zľava, {y} % zhora', 62, 38)).toBe('62 % zľava, 38 % zhora')
  })
})

describe('withMedia', () => {
  const media: CollectionConfig = { slug: 'media', upload: true, fields: [] }
  const files: CollectionConfig = { slug: 'files', upload: true, fields: [] }
  const posts: CollectionConfig = { slug: 'posts', fields: [] }
  const listOf = (config: Config, slug: string) =>
    config.collections?.find((c) => c.slug === slug)?.admin?.components?.views?.list?.Component

  it('upload kolekcie dostanú knižnicu, ostatné ostanú', () => {
    const out = withMedia({ collections: [media, posts] } as Config)
    expect(listOf(out, 'media')).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#MediaListView',
      serverProps: { kit: { altField: 'alt', labels: defaultMediaLabels } },
    })
    expect(out.collections?.[1]).toBe(posts)
  })

  it('len vybrané kolekcie, vlastný List view a `false` majú prednosť', () => {
    const own: CollectionConfig = {
      ...files,
      admin: { components: { views: { list: { Component: '/my#List' } } } },
    }
    const out = withMedia({ collections: [media, own] } as Config, { collections: ['files'] })
    expect(out.collections?.[0]).toBe(media)
    expect(listOf(out, 'files')).toBe('/my#List')
    const off = { collections: [media] } as Config
    expect(withMedia(off, false)).toBe(off)
  })

  it('texty sa dajú prepísať, plurál po častiach', () => {
    const out = withMedia({ collections: [media] } as Config, {
      altField: 'popis',
      labels: { grid: 'Dlaždice', files: { many: 'fotiek' } as never },
    })
    expect(listOf(out, 'media')).toMatchObject({
      serverProps: {
        kit: {
          altField: 'popis',
          labels: { grid: 'Dlaždice', files: { one: 'súbor', few: 'súbory', many: 'fotiek' } },
        },
      },
    })
  })
})

describe('patchMedia (uloženie v detaile bez načítania stránky)', () => {
  const tile = (id: string, kind: MediaItem['kind'], alt: string): MediaItem => ({
    id,
    href: `/admin/collections/media/${id}`,
    name: `${id}.jpg`,
    kind,
    alt,
    meta: '',
    widths: [],
    focal: null,
  })
  const items = [tile('1', 'image', ''), tile('2', 'image', 'Ring'), tile('3', 'video', '')]
  const counts = { all: 3, image: 2, video: 1, document: 0, noAlt: 1 }

  it('bez zmien vráti rovnaké dlaždice aj počty', () => {
    const out = patchMedia(items, counts, {})
    expect(out.items).toEqual(items)
    expect(out.counts).toBe(counts)
  })

  it('doplnený a zmazaný alt upraví dlaždicu aj počet „Bez popisu“', () => {
    const filled = patchMedia(items, counts, { '1': { alt: 'Tréning' } })
    expect(filled.items[0].alt).toBe('Tréning')
    expect(filled.counts?.noAlt).toBe(0)

    const cleared = patchMedia(items, counts, { '2': { alt: '' } })
    expect(cleared.counts?.noAlt).toBe(2)
  })

  it('počet ako na serveri: alt so samými medzerami „Bez popisu“ neráta', () => {
    const spaces = [tile('4', 'image', '  ')]
    const zero = { ...counts, noAlt: 0 }
    expect(patchMedia(spaces, zero, { '4': { alt: 'Ring' } }).counts?.noAlt).toBe(0)
    expect(patchMedia(items, counts, { '2': { alt: ' ' } }).counts).toBe(counts)
  })

  it('missingAlt: len obrázok s prázdnym (aj medzerami) popisom', () => {
    expect(missingAlt({ kind: 'image', alt: '' })).toBe(true)
    expect(missingAlt({ kind: 'image', alt: '  ' })).toBe(true)
    expect(missingAlt({ kind: 'image', alt: 'Ring' })).toBe(false)
    expect(missingAlt({ kind: 'video', alt: '' })).toBe(false)
  })

  it('video a bod záujmu počet nemenia; bez počtov ostane null', () => {
    const out = patchMedia(items, counts, {
      '3': { alt: 'Klip' },
      '2': { focal: { x: 40, y: 60 } },
    })
    expect(out.counts).toBe(counts)
    expect(out.items[1].focal).toEqual({ x: 40, y: 60 })
    expect(patchMedia(items, null, { '1': { alt: 'x' } }).counts).toBeNull()
  })
})

describe('nahradenie súboru', () => {
  it('progressPercent: zaokrúhli, ohraničí a bez veľkosti vráti 0', () => {
    expect(progressPercent(50, 200)).toBe(25)
    expect(progressPercent(300, 200)).toBe(100)
    expect(progressPercent(-5, 200)).toBe(0)
    expect(progressPercent(10, 0)).toBe(0)
  })

  it('errorMessage: chyba poľa, potom chyba, inak záložný text', () => {
    expect(
      errorMessage({ errors: [{ message: 'A', data: { errors: [{ message: 'B' }] } }] }, 'Z'),
    ).toBe('B')
    expect(errorMessage({ errors: [{ message: 'A' }] }, 'Z')).toBe('A')
    expect(errorMessage(null, 'Z')).toBe('Z')
    expect(errorMessage({}, 'Z')).toBe('Z')
  })
})
