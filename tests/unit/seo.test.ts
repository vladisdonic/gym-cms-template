import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { indexingHeaders, isIndexable, NOINDEX } from '@/lib/indexing'
import {
  articleJsonLd,
  breadcrumbJsonLd,
  clubJsonLd,
  faqJsonLd,
  openingHours,
  sameAs,
  serializeJsonLd,
  siteGraphJsonLd,
} from '@/lib/jsonld'
import { cropBox, displayHost, OG_PHOTO, parsePosition, titleFontSize, titleLines } from '@/lib/og'
import { LEGACY_REDIRECTS, legacyRedirects } from '@/lib/redirects'
import type { Slot, SlotTraining, Weekday } from '@/lib/schedule'
import {
  absoluteUrl,
  applyTitleTemplate,
  firstText,
  hasPlaceholder,
  latest,
  mediaOf,
  mediaUrl,
  notFoundMetadata,
  pageMetadata,
  realText,
  SERP_PREVIEW,
  siteMetadata,
} from '@/lib/seo'
import type { Media } from '@/payload-types'
// Kit nemá tieto čisté funkcie v exporte balíka; test zhody ich berie priamo zo zdroja.
import {
  serpDescription,
  serpTitle,
  sourceValue,
} from '../../packages/payload-admin-kit/src/panel/serp'

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com')
  vi.stubEnv('SITE_INDEXABLE', '1')
})
afterEach(() => vi.unstubAllEnvs())

const site = {
  legalName: 'Občianske združenie GYM STARTER Muay Thai',
  address: {
    building: '[Budova]',
    street: 'Ulica 1',
    zip: '040 11',
    city: 'Mesto',
  },
  phone: { display: '+421 900 000 000', tel: '+421 900 000 000' },
  email: 'info@example.com',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Ulica+1',
  geo: { lat: null, lng: null },
  social: {
    instagram: 'https://www.instagram.com/yourgym/',
    facebook: '',
    youtube: ' https://www.youtube.com/channel/x ',
  },
  seo: {
    defaultTitle: 'Gym Starter — Thajský box',
    titleTemplate: '%s — Gym Starter',
    description: 'Pre deti, mládež aj dospelých.',
  },
}

const training = (durationMinutes = 60, name = 'Thailand Mix'): SlotTraining => ({
  id: 1,
  name,
  slug: 'x',
  category: 'mix',
  durationMinutes,
  firstTrainingAudience: [],
  order: 1,
})

let nextId = 1
const slot = (weekday: Weekday, time: string, durationMinutes = 60): Slot => ({
  id: nextId++,
  weekday,
  time,
  training: training(durationMinutes),
  trainerName: null,
  validFrom: '2026-09-01',
  validTo: null,
  excludeFromFirstTraining: false,
  note: null,
})

describe('seo — titulky, popisy, adresy', () => {
  it('šablóna titulku z site.seo', () => {
    expect(applyTitleTemplate('%s — Gym Starter', 'Tréningy')).toBe('Tréningy — Gym Starter')
    expect(applyTitleTemplate('| Gym Starter', 'Blog')).toBe('Blog | Gym Starter')
  })

  it('prvý neprázdny text, riadky zlúčené', () => {
    expect(firstText(null, '  ', 'Thajský box.\nOd roku 2015', 'x')).toBe(
      'Thajský box. Od roku 2015',
    )
    expect(firstText(undefined, '')).toBeUndefined()
  })

  it('absolútne adresy na NEXT_PUBLIC_SITE_URL', () => {
    expect(absoluteUrl('/treningy')).toBe('https://example.com/treningy')
    expect(absoluteUrl('blog')).toBe('https://example.com/blog')
    expect(absoluteUrl('https://media.example.com/a.jpg')).toBe('https://media.example.com/a.jpg')
  })

  it('URL a dokument z Médií (imageRef aj upload, id bez depth = null)', () => {
    const media = { id: 3, url: '/api/media/file/a.jpg', filename: 'a.jpg' } as Media
    expect(mediaUrl(media)).toBe('https://example.com/api/media/file/a.jpg')
    expect(mediaUrl({ ...media, url: 'https://media.example.com/a.jpg' })).toBe(
      'https://media.example.com/a.jpg',
    )
    expect(mediaUrl(3)).toBeNull()
    expect(mediaOf({ image: media, caption: 'x' })).toBe(media)
    expect(mediaOf(media)).toBe(media)
    expect(mediaOf({ image: 3 })).toBeNull()
  })

  it('najnovší dátum pre lastModified', () => {
    expect(latest('2026-11-01T00:00:00Z', null, '2026-11-13T10:00:00Z', 'zlý')?.toISOString()).toBe(
      '2026-11-13T10:00:00.000Z',
    )
    expect(latest(undefined)).toBeUndefined()
  })
})

describe('seo — pageMetadata', () => {
  it('podstránka: šablóna, popis z lede, canonical, OG sk_SK, Twitter karta', () => {
    const meta = pageMetadata({
      site,
      seo: { title: 'Tréningy a rozvrh' },
      path: '/treningy',
      name: 'Tréningy',
      description: 'Pre všetky vekové kategórie.',
    })
    expect(meta.title).toEqual({ absolute: 'Tréningy a rozvrh — Gym Starter' })
    expect(meta.description).toBe('Pre všetky vekové kategórie.')
    expect(meta.alternates?.canonical).toBe('https://example.com/treningy')
    expect(meta.openGraph).toMatchObject({
      type: 'website',
      locale: 'sk_SK',
      siteName: 'Gym Starter Muay Thai',
      url: 'https://example.com/treningy',
      title: 'Tréningy a rozvrh — Gym Starter',
    })
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image' })
    expect(meta.robots).toBeUndefined()
  })

  it('úvod: celý titulok bez šablóny, popis zo site.seo', () => {
    const meta = pageMetadata({ site, seo: { title: ' ' }, path: '/', home: true })
    expect(meta.title).toEqual({ absolute: 'Gym Starter — Thajský box' })
    expect(meta.description).toBe('Pre deti, mládež aj dospelých.')
    expect(meta.alternates?.canonical).toBe('https://example.com/')
  })

  it('seo.description má prednosť; článok s dátumami a noindex v náhľade', () => {
    const meta = pageMetadata({
      site,
      seo: { description: 'Vlastný popis' },
      path: '/blog/pml',
      name: 'Zápasový večer',
      description: 'Perex',
      noindex: true,
      article: { publishedTime: '2026-10-03T10:00:00Z', authors: ['Autor'] },
    })
    expect(meta.description).toBe('Vlastný popis')
    expect(meta.openGraph).toMatchObject({
      type: 'article',
      publishedTime: '2026-10-03T10:00:00Z',
      authors: ['Autor'],
    })
    expect(meta.robots).toEqual({ index: false, follow: false })
  })
})

describe('seo — predvolené metadáta a 404', () => {
  it('siteMetadata: metadataBase, šablóna titulku, názov značky, popis bez zástupného textu', () => {
    const meta = siteMetadata(site)
    expect(meta.metadataBase?.toString()).toBe('https://example.com/')
    expect(meta.title).toEqual({ default: site.seo.defaultTitle, template: '%s — Gym Starter' })
    expect(meta.description).toBe(site.seo.description)
    expect(meta.openGraph).toMatchObject({ locale: 'sk_SK', siteName: 'Gym Starter Muay Thai' })
    expect(meta.robots).toBeUndefined()
    const placeholder = { seo: { ...site.seo, description: 'Popis [doplní klub]' } }
    expect(siteMetadata(placeholder).description).toBeUndefined()
  })

  it('siteMetadata mimo ostrej domény: noindex', () => {
    vi.stubEnv('SITE_INDEXABLE', '')
    expect(siteMetadata(site).robots).toEqual({ index: false, follow: false })
  })

  it('notFoundMetadata: titulok zo šablóny, robots null (noindex pridá Next, bez druhej meta)', () => {
    const meta = notFoundMetadata(site, '404 — Stránka sa nenašla', 'Odkaz je zastaraný.')
    expect(meta).toEqual({
      title: { absolute: '404 — Stránka sa nenašla — Gym Starter' },
      description: 'Odkaz je zastaraný.',
      robots: null,
    })
    // global-not-found: predvolené + 404 → robots z 404 prepíše noindex zo siteMetadata
    vi.stubEnv('SITE_INDEXABLE', '')
    expect({ ...siteMetadata(site), ...meta }.robots).toBeNull()
  })
})

describe('seo — indexovanie len na ostrej doméne (SITE_INDEXABLE)', () => {
  it('1 / true = indexovať, inak noindex', () => {
    for (const value of ['1', 'true', ' TRUE ']) {
      vi.stubEnv('SITE_INDEXABLE', value)
      expect(isIndexable()).toBe(true)
    }
    for (const value of ['', '0', 'false', 'no']) {
      vi.stubEnv('SITE_INDEXABLE', value)
      expect(isIndexable()).toBe(false)
    }
  })

  it('bez SITE_INDEXABLE: meta robots noindex na každej stránke a X-Robots-Tag na všetko', () => {
    vi.stubEnv('SITE_INDEXABLE', '')
    const meta = pageMetadata({ site, path: '/treningy', name: 'Tréningy' })
    expect(meta.robots).toEqual({ index: false, follow: false })
    expect(indexingHeaders()).toEqual([
      { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: NOINDEX }] },
    ])
  })

  it('so SITE_INDEXABLE=1 noindex len admin, API a náhľad', () => {
    const rules = indexingHeaders()
    expect(rules.map((r) => r.source)).toEqual(['/admin/:path*', '/api/:path*', '/next/:path*'])
    for (const rule of rules) {
      expect(rule.headers).toEqual([{ key: 'X-Robots-Tag', value: NOINDEX }])
      for (const path of [rule.source.replace('/:path*', ''), rule.source.replace(':path*', 'a/b')])
        expect(getPathMatch(rule.source)(path)).toBeTruthy()
    }
    expect(getPathMatch('/admin/:path*')('/treningy')).toBe(false)
  })
})

describe('jsonld — otváracie hodiny z rozvrhu', () => {
  it('pre každý deň prvý začiatok → posledný koniec podľa durationMinutes', () => {
    const hours = openingHours([
      slot(1, '17:00'),
      slot(1, '07:00'),
      slot(1, '18:30', 90),
      slot(3, '15:30', 45),
      slot(7, '09:00'),
    ])
    expect(hours).toEqual([
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'Monday',
        opens: '07:00',
        closes: '20:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'Wednesday',
        opens: '15:30',
        closes: '16:15',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'Sunday',
        opens: '09:00',
        closes: '10:00',
      },
    ])
  })

  it('kratší tréning skôr nezníži koniec; tréning cez polnoc končí 23:59; prázdny rozvrh', () => {
    expect(openingHours([slot(2, '18:00', 120), slot(2, '19:00', 30)])[0].closes).toBe('20:00')
    expect(openingHours([slot(5, '23:30', 60)])[0].closes).toBe('23:59')
    expect(openingHours([])).toEqual([])
  })
})

describe('jsonld — klub', () => {
  const slots = [slot(1, '07:00'), slot(2, '17:00')]

  it('ExerciseGym (podtyp LocalBusiness) s povinnými poľami', () => {
    const data = clubJsonLd({ site, slots, image: 'https://example.com/x.jpg' })
    const parsed = JSON.parse(serializeJsonLd(data))
    expect(parsed['@context']).toBe('https://schema.org')
    expect(parsed['@type']).toBe('ExerciseGym')
    expect(parsed['@id']).toBe('https://example.com/#klub')
    expect(parsed.name).toBeTruthy()
    expect(parsed.legalName).toBe(site.legalName)
    expect(parsed.url).toBe('https://example.com/')
    expect(parsed.logo).toBe('https://example.com/logo.png')
    expect(parsed.image).toBe('https://example.com/x.jpg')
    expect(parsed.telephone).toBe('+421 900 000 000')
    expect(parsed.email).toBe(site.email)
    expect(parsed.address).toEqual({
      '@type': 'PostalAddress',
      streetAddress: 'Ulica 1',
      postalCode: '040 11',
      addressLocality: 'Mesto',
      addressCountry: 'SK',
    })
    expect(parsed.areaServed).toEqual({ '@type': 'City', name: 'Mesto' })
    expect(parsed.openingHoursSpecification).toHaveLength(2)
    expect(parsed.hasMap).toBe(site.mapsUrl)
  })

  it('sameAs len vyplnené siete, geo len pri vyplnených súradniciach', () => {
    expect(sameAs(site.social)).toEqual([
      'https://www.instagram.com/yourgym/',
      'https://www.youtube.com/channel/x',
    ])
    const noGeo = clubJsonLd({ site, slots })
    expect(noGeo).not.toHaveProperty('geo')
    expect(noGeo).not.toHaveProperty('image')
    expect(
      clubJsonLd({ site: { ...site, geo: { lat: 48.7, lng: null } }, slots }),
    ).not.toHaveProperty('geo')
    expect(clubJsonLd({ site: { ...site, geo: { lat: 48.7, lng: 21.2 } }, slots }).geo).toEqual({
      '@type': 'GeoCoordinates',
      latitude: 48.7,
      longitude: 21.2,
    })
    const empty = clubJsonLd({
      site: { ...site, social: { instagram: '', facebook: null, youtube: undefined } },
      slots: [],
    })
    expect(empty).not.toHaveProperty('sameAs')
    expect(empty).not.toHaveProperty('openingHoursSpecification')
  })
})

describe('jsonld — web, navigačná cesta, časté otázky', () => {
  it('@graph: WebSite s vydavateľom = klub a klub bez vlastného @context', () => {
    const graph = siteGraphJsonLd({ site, slots: [] })
    expect(graph['@context']).toBe('https://schema.org')
    const [web, club] = graph['@graph']
    expect(web).toEqual({
      '@type': 'WebSite',
      '@id': 'https://example.com/#web',
      url: 'https://example.com/',
      name: 'Gym Starter Muay Thai',
      inLanguage: 'sk-SK',
      publisher: { '@id': 'https://example.com/#klub' },
    })
    expect(club).toMatchObject({ '@type': 'ExerciseGym', '@id': 'https://example.com/#klub' })
    expect(club).not.toHaveProperty('@context')
    // vydavateľ článku = ten istý uzol: rovnaký @id aj typ (bez rozporu pri zlúčení)
    const article = articleJsonLd({
      post: {
        title: 'x',
        slug: 'x',
        excerpt: 'Perex',
        publishedAt: '2026-10-03T10:00:00Z',
        updatedAt: '2026-10-03T10:00:00Z',
        author: null,
        seo: undefined,
      },
      site,
      url: 'https://example.com/blog/x',
      images: [],
    })
    expect(article.publisher).toMatchObject({
      '@type': club['@type'],
      '@id': club['@id'],
      logo: (club as { logo: string }).logo,
    })
  })

  it('BreadcrumbList s poradím a absolútnymi adresami', () => {
    expect(
      breadcrumbJsonLd([
        { name: 'Gym Starter', path: '/' },
        { name: 'Blog', path: '/blog' },
      ]),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Gym Starter', item: 'https://example.com/' },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://example.com/blog' },
      ],
    })
  })

  it('FAQPage bez otázok so zástupným miestom; bez otázok null', () => {
    const faq = faqJsonLd([
      { q: 'Musím mať kondíciu?', a: 'Nie.\nPrídeš taký, aký si.' },
      { q: 'Od koľkých rokov?', a: 'Deti trénujú od … [Spodnú vekovú hranicu doplní klub.]' },
    ])
    expect(faq).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Musím mať kondíciu?',
          acceptedAnswer: { '@type': 'Answer', text: 'Nie. Prídeš taký, aký si.' },
        },
      ],
    })
    expect(faqJsonLd([{ q: '[Otázku doplní klub]', a: 'x' }])).toBeNull()
  })

  it('zástupné miesta [..] sa do vyhľadávačov nedostanú', () => {
    expect(hasPlaceholder('[Meno autora]')).toBe(true)
    expect(hasPlaceholder('Bronz · U24 −71 kg [overiť]')).toBe(true)
    expect(hasPlaceholder('Bez zátvoriek')).toBe(false)
    expect(hasPlaceholder('Výsledky turnaja [video v článku]')).toBe(false)
    expect(hasPlaceholder('Finále [1. kolo]')).toBe(false)
    expect(hasPlaceholder('[cena]')).toBe(true)
    expect(hasPlaceholder('[dátum] 2026')).toBe(true)
    expect(hasPlaceholder('… [Podmienky parkovania overí klub.]')).toBe(true)
    expect(realText('[Meno autora]', '  ', 'Klub')).toBe('Klub')
    expect(realText('[cena]')).toBeUndefined()
    const meta = pageMetadata({
      site,
      path: '/blog/warzone',
      name: 'Ukážka',
      description: 'Naši v klietke. [Výsledky doplní klub.]',
    })
    expect(meta.description).toBe(site.seo.description)
  })
})

describe('jsonld — článok', () => {
  const post = {
    title: 'Zápasový večer: od šatne až po ring',
    slug: 'zapasovy-vecer-od-satne-az-po-ring',
    excerpt: 'Sobotný večer v Třinci patril thajskému boxu.',
    publishedAt: '2026-10-03T10:00:00.000Z',
    updatedAt: '2026-11-13T10:00:00.000Z',
    author: 'Peter Tréner',
    seo: undefined,
  }
  const url = 'https://example.com/blog/zapasovy-vecer-od-satne-az-po-ring'

  it('BlogPosting s povinnými poľami Google (headline, image, dátumy, autor, vydavateľ)', () => {
    const parsed = JSON.parse(
      serializeJsonLd(articleJsonLd({ post, site, url, images: ['https://example.com/c.jpg'] })),
    )
    expect(parsed).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      image: ['https://example.com/c.jpg'],
      inLanguage: 'sk-SK',
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      author: { '@type': 'Person', name: 'Peter Tréner' },
      publisher: {
        '@type': 'ExerciseGym',
        '@id': 'https://example.com/#klub',
        name: 'Gym Starter Muay Thai',
        logo: 'https://example.com/logo.png',
      },
    })
  })

  it('autor so zástupným miestom ([Meno autora]) → autorom je klub', () => {
    const data = articleJsonLd({
      post: { ...post, author: '[Meno autora]' },
      site,
      url,
      images: [],
    })
    expect(data.author).toMatchObject({
      '@type': 'ExerciseGym',
      '@id': 'https://example.com/#klub',
    })
  })

  it('bez autora je autorom klub; bez obrázka chýba image', () => {
    const data = articleJsonLd({ post: { ...post, author: ' ' }, site, url, images: [] })
    expect(data.author).toMatchObject({ '@type': 'ExerciseGym' })
    expect(data).not.toHaveProperty('image')
  })

  it('serializácia escapuje „<“, aby text nezavrel <script>', () => {
    const json = serializeJsonLd({ headline: '</script><script>alert(1)</script>' })
    expect(json).not.toContain('<')
    expect(JSON.parse(json).headline).toBe('</script><script>alert(1)</script>')
  })
})

describe('og — výrez fotky a titulok', () => {
  it('object-position „50% 28%“', () => {
    expect(parsePosition('50% 28%')).toEqual([0.5, 0.28])
    expect(parsePosition('40%')).toEqual([0.4, 0.4])
    expect(parsePosition(null)).toEqual([0.5, 0.5])
    expect(parsePosition('center top')).toEqual([0.5, 0.5])
  })

  it('výrez ako object-fit: cover s pomerom printu', () => {
    // na šírku: zachová výšku, posun podľa x
    const wide = cropBox(3000, 2000, OG_PHOTO, '50% 28%')
    expect(wide.height).toBe(2000)
    expect(wide.width).toBe(Math.round(2000 * (OG_PHOTO.width / OG_PHOTO.height)))
    expect(wide.left).toBe(Math.round((3000 - wide.width) * 0.5))
    expect(wide.top).toBe(0)
    // na výšku: zachová šírku, posun podľa y
    const tall = cropBox(1000, 3000, OG_PHOTO, '0% 100%')
    expect(tall.width).toBe(1000)
    expect(tall.top + tall.height).toBe(3000)
    expect(tall.left).toBe(0)
  })

  it('riadky titulku z multilineText a veľkosť podľa dĺžky', () => {
    expect(titleLines('Thajský box.\nOd roku 2015\n\nv meste. ')).toEqual([
      'Thajský box.',
      'Od roku 2015',
      'v meste.',
    ])
    expect(titleFontSize(['Blog'], true)).toBeGreaterThan(
      titleFontSize(['Zápasový večer: od šatne až po ring'], true),
    )
    expect(titleFontSize(['Blog'], false)).toBeGreaterThan(titleFontSize(['Blog'], true))
    expect(displayHost('https://www.example.com/')).toBe('example.com')
  })
})

/** Staré URL zo starého webu → očakávaný cieľ. */
const OLD_URLS: Record<string, string> = {
  '/2019/11/10/20-best-healthy-recipes/': '/blog',
  '/2019/11/10/tips-to-find-training-partners/': '/blog',
  '/2019/11/26/new-juices-available-now/': '/blog',
  '/2019/11/26/the-best-protein-shake/': '/blog',
  '/2019/11/26/ultimate-cardio-workout/': '/blog',
  '/about/': '/#klub',
  '/author/admin/': '/blog',
  '/category/food/': '/blog',
  '/category/gym/': '/blog',
  '/category/tips-tricks/': '/blog',
  '/element_category/sections/': '/',
  '/faq-items/': '/treningy',
  '/fusion_tb_category/content/': '/',
  '/fusion_tb_category/footer/': '/',
  '/fusion_tb_category/header/': '/',
  '/fusion_tb_category/page_title_bar/': '/',
  '/kategoria-produktu/equipment/': '/',
  '/kategoria-produktu/nezaradene/': '/',
  '/kontakt/': '/#kontakt',
  '/kontrola-objednavky/': '/',
  '/kosik/': '/',
  '/my-account/': '/',
  '/playlists/': '/blog',
  '/playlists/lift-firm-perk-up/': '/blog',
  '/podujatia/': '/blog',
  '/portfolio_category/eventy/': '/blog',
  '/produkt/chranice-holeni/': '/',
  '/produkt/rukavice/': '/',
  '/shop/': '/',
  '/shop/feed/': '/',
  '/feed/': '/blog',
  '/comments/feed/': '/blog',
  '/treneri/': '/#treneri',
  '/ukazka-strany/': '/',
  '/videos/': '/blog',
  '/videos/summer-muay-thai-camp-vol-1/': '/blog',
  '/videos/summer-muay-thai-camp-vol-2/': '/blog',
  '/videos/summer-muay-thai-camp-vol-3/': '/blog',
}

/** Prvé pravidlo, ktoré zachytí cestu (rovnaké voľby ako Next pre vlastné presmerovania). */
const resolve = (pathname: string) =>
  legacyRedirects().find(
    (r) => getPathMatch(r.source, { strict: true, removeUnnamedParams: true })(pathname) !== false,
  )

describe('presmerovania zo starého webu', () => {
  it.each(Object.entries(OLD_URLS))('%s → 301 %s', (from, to) => {
    expect(resolve(from)).toMatchObject({ destination: to, statusCode: 301 })
    expect(resolve(from.replace(/\/$/, ''))).toMatchObject({ destination: to, statusCode: 301 })
  })

  it('nové stránky sa nepresmerujú, lomka na konci → 308 ako vstavané pravidlo Next', () => {
    for (const path of [
      '/',
      '/treningy',
      '/prvy-trening',
      '/blog',
      '/blog/pml',
      '/admin',
      '/api/x',
    ]) {
      expect(resolve(path)).toBeUndefined()
    }
    for (const path of ['/treningy/', '/blog/', '/admin/']) {
      expect(resolve(path)).toMatchObject({ source: '/:path+/', permanent: true })
    }
  })

  it('ciele sú existujúce route, žiadne pravidlo nepresmeruje samo na seba', () => {
    const routes = ['/', '/treningy', '/prvy-trening', '/blog']
    for (const { source, destination } of LEGACY_REDIRECTS) {
      expect(routes).toContain(destination.split('#')[0])
      expect(source).not.toBe(destination)
    }
  })
})

describe('seo — náhľad v Googli v admine sa zhoduje s webom (SERP_PREVIEW)', () => {
  /** Hodnota podľa cesty formulára (`layout.0.title`) ako v stave formulára Payloadu. */
  const getter = (doc: object) => (path: string) =>
    path
      .split('.')
      .reduce<unknown>(
        (acc, key) =>
          acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined,
        doc,
      )
  const isPlaceholder = (text: string) =>
    new RegExp(SERP_PREVIEW.placeholder.source, SERP_PREVIEW.placeholder.flags).test(text)

  const admin = (collection: 'posts' | 'pages', doc: object) => {
    const get = getter(doc)
    const own = SERP_PREVIEW.collections[collection]
    const defaults = getter(site)
    return {
      title: serpTitle({
        custom: get('seo.title'),
        names: own.name.map((s) => sourceValue(get, s)),
        defaultTitle: defaults(SERP_PREVIEW.site.defaultTitle),
        template: defaults(SERP_PREVIEW.site.titleTemplate) as string,
      }),
      description: serpDescription({
        custom: get('seo.description'),
        fallbacks: own.description.map((s) => sourceValue(get, s)),
        siteDefault: defaults(SERP_PREVIEW.site.description),
        isPlaceholder,
      }),
    }
  }
  const web = (meta: ReturnType<typeof pageMetadata>) => ({
    title: (meta.title as { absolute: string }).absolute,
    description: meta.description ?? '',
  })

  const posts = [
    { title: 'Zápasový večer', excerpt: 'Perex článku.', seo: {} },
    {
      title: 'Zápasový večer',
      excerpt: 'Perex.',
      seo: { title: 'Vlastný', description: 'Vlastný popis.' },
    },
    { title: 'Zápasový večer', excerpt: '[Perex doplní klub.]', seo: { description: '' } },
  ]
  it.each(posts)('článok %#', (post) => {
    expect(admin('posts', post)).toEqual(
      web(
        pageMetadata({
          site,
          seo: post.seo,
          path: '/blog/x',
          name: post.title,
          description: post.excerpt,
        }),
      ),
    )
  })

  const pages = [
    {
      title: 'Leto',
      layout: [{ blockType: 'pageHeader', title: 'Letný kemp', lede: 'Úvod.' }],
      seo: {},
    },
    { title: 'Leto', layout: [{ blockType: 'text', title: 'Iný blok', lede: 'Nie.' }], seo: {} },
    { title: 'Leto', layout: [], seo: { title: 'SEO titulok' } },
  ]
  it.each(pages)('stránka %#', (page) => {
    const header = page.layout[0]?.blockType === 'pageHeader' ? page.layout[0] : null
    expect(admin('pages', page)).toEqual(
      web(
        pageMetadata({
          site,
          seo: page.seo,
          path: '/leto',
          name: firstText(header?.title, page.title),
          description: header?.lede,
        }),
      ),
    )
  })
})
