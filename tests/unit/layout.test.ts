import { describe, expect, it } from 'vitest'

import { srcSetFor } from '@/components/ui/Img'
import { FOOTER, NAV } from '@/lib/copy'
import { navCurrent, navHref } from '@/lib/nav'
import type { Media } from '@/payload-types'

describe('navHref', () => {
  it('kotvy HP sú na homepage #…, z podstránok /#…', () => {
    expect(navHref({ anchor: 'treneri' }, true)).toBe('#treneri')
    expect(navHref({ anchor: 'treneri' }, false)).toBe('/#treneri')
    expect(navHref({ path: '/blog' }, true)).toBe('/blog')
  })

  it('nav má kotvy #treneri #turnaj #klub #kontakt a stránky Tréningy, Blog', () => {
    expect(NAV.items.map((i) => navHref(i.target, false))).toEqual([
      '/treningy',
      '/#treneri',
      '/#turnaj',
      '/blog',
      '/#klub',
      '/#kontakt',
    ])
    expect(FOOTER.club.links.map((l) => navHref(l.target, true))).toEqual([
      '#klub',
      '#treneri',
      '#poriadok',
      '/blog',
    ])
  })
})

describe('navCurrent', () => {
  const treningy = { path: '/treningy' } as const
  const blog = { path: '/blog' } as const

  it('vlastná stránka = page, článok zvýrazní Blog ako true', () => {
    expect(navCurrent(treningy, 'treningy')).toBe('page')
    expect(navCurrent(blog, 'blog')).toBe('page')
    expect(navCurrent(blog, 'clanok')).toBe('true')
  })

  it('kotvy a iné stránky nie sú aktívne', () => {
    expect(navCurrent({ anchor: 'klub' }, 'home')).toBeUndefined()
    expect(navCurrent(treningy, 'prvy-trening')).toBeUndefined()
    expect(navCurrent(blog, null)).toBeUndefined()
  })
})

describe('srcSetFor', () => {
  const media = {
    id: 1,
    alt: 'Tréning na lapy',
    filename: 'a.jpg',
    url: '/api/media/file/a.jpg',
    updatedAt: '',
    createdAt: '',
    sizes: {
      w800webp: { url: '/a-800.webp', width: 800 },
      w480webp: { url: '/a-480.webp', width: 480 },
      w480avif: { url: '/a-480.avif', width: 480 },
      // veľkosť väčšia než originál Payload nevygeneruje → bez url
      w1920avif: { url: null, width: null },
    },
  } as unknown as Media

  it('zoradí veľkosti podľa šírky a vynechá negenerované', () => {
    expect(srcSetFor(media, 'webp')).toBe('/a-480.webp 480w, /a-800.webp 800w')
    expect(srcSetFor(media, 'avif')).toBe('/a-480.avif 480w')
  })

  it('bez veľkostí je prázdny (logo menšie než 480 px)', () => {
    expect(srcSetFor({ ...media, sizes: {} }, 'webp')).toBe('')
  })
})
