import { expect, type Page, test } from '@playwright/test'

/**
 * SEO: metadáta v <head>, OG obrázky, JSON-LD, sitemap, robots, 404 a 301 zo starého
 * webu. Nezávisí od viewportu → len projekt desktop. Očakáva obsah zo seedu.
 */
test.beforeEach(() => {
  test.skip(test.info().project.name !== 'desktop', 'nezávisí od viewportu')
})

const PAGES = [
  { path: '/', title: 'Gym Starter — Thajský box' },
  { path: '/treningy', title: 'Tréningy a rozvrh thajského boxu v meste — Gym Starter' },
  { path: '/prvy-trening', title: 'Prvý tréning thajského boxu zdarma — Gym Starter' },
  { path: '/blog', title: 'Blog: zápasy a novinky z klubu — Gym Starter' },
  {
    path: '/blog/zapasovy-vecer-od-satne-az-po-ring',
    title: 'Zápasový večer: od šatne až po ring — Gym Starter',
  },
]

const meta = (page: Page, attr: 'name' | 'property', key: string) =>
  page.locator(`head meta[${attr}="${key}"]`).first().getAttribute('content')

/** Rozmery PNG z hlavičky IHDR. */
const pngSize = (buf: Buffer) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) })

type Node = Record<string, unknown>

/** Všetky uzly JSON-LD na stránke (bloky aj položky `@graph`). */
const jsonLd = async (page: Page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).flatMap((text) => {
    const data = JSON.parse(text) as Node
    return Array.isArray(data['@graph']) ? (data['@graph'] as Node[]) : [data]
  })

for (const { path, title } of PAGES) {
  test(`${path}: title, description, canonical, Open Graph a Twitter karta`, async ({
    page,
    request,
  }) => {
    const res = await page.goto(path)
    expect(res?.status()).toBe(200)
    await expect(page).toHaveTitle(title)
    await expect(page.locator('html')).toHaveAttribute('lang', 'sk')

    // Popis zo seedu (SEO): 70–160 znakov, bez zástupných textov.
    const description = await meta(page, 'name', 'description')
    expect(description!.length).toBeGreaterThanOrEqual(70)
    expect(description!.length).toBeLessThanOrEqual(160)
    expect(description).not.toContain('[')

    const canonical = await page.locator('head link[rel="canonical"]').getAttribute('href')
    expect(canonical).toMatch(/^https?:\/\//)
    expect(new URL(canonical!).pathname).toBe(path)
    // Indexovanie len so SITE_INDEXABLE=1 (ostrá doména): inak meta robots aj X-Robots-Tag noindex.
    const robotsMeta = page.locator('head meta[name="robots"]')
    const robots = (await robotsMeta.count())
      ? await robotsMeta.first().getAttribute('content')
      : null
    const header = res?.headers()['x-robots-tag'] ?? null
    if (robots === null) expect(header).toBeNull()
    else {
      expect(robots).toBe('noindex, nofollow')
      expect(header).toBe('noindex, nofollow')
    }

    expect(await meta(page, 'property', 'og:title')).toBe(title)
    expect(await meta(page, 'property', 'og:description')).toBe(description)
    expect(await meta(page, 'property', 'og:url')).toBe(canonical)
    expect(await meta(page, 'property', 'og:locale')).toBe('sk_SK')
    expect(await meta(page, 'property', 'og:type')).toBe(
      path.startsWith('/blog/') ? 'article' : 'website',
    )
    expect(await meta(page, 'property', 'og:site_name')).toBeTruthy()
    expect(await meta(page, 'property', 'og:image:width')).toBe('1200')
    expect(await meta(page, 'property', 'og:image:height')).toBe('630')
    expect(await meta(page, 'property', 'og:image:alt')).toBeTruthy()
    expect(await meta(page, 'name', 'twitter:card')).toBe('summary_large_image')
    expect(await meta(page, 'name', 'twitter:title')).toBe(title)

    // OG aj Twitter obrázok sa vygenerujú: PNG 1200 × 630 z route segmentu stránky.
    for (const key of ['og:image', 'twitter:image']) {
      const src = await meta(page, key === 'og:image' ? 'property' : 'name', key)
      expect(src).toMatch(/^https?:\/\//)
      const image = await request.get(new URL(src!).pathname + new URL(src!).search)
      expect(image.status()).toBe(200)
      expect(image.headers()['content-type']).toBe('image/png')
      expect(pngSize(await image.body())).toEqual({ width: 1200, height: 630 })
    }
  })
}

test('JSON-LD webu a klubu: WebSite + ExerciseGym s adresou, kontaktom a hodinami', async ({
  page,
}) => {
  await page.goto('/')
  const nodes = await jsonLd(page)
  const web = nodes.find((d) => d['@type'] === 'WebSite')
  const club = nodes.find((d) => d['@type'] === 'ExerciseGym')
  expect(web).toMatchObject({ name: 'Gym Starter Muay Thai', inLanguage: 'sk-SK' })
  expect(web!.publisher).toEqual({ '@id': club!['@id'] })
  expect(club).toMatchObject({
    '@type': 'ExerciseGym',
    telephone: '+421 900 000 000',
    email: 'info@example.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Ulica 1',
      postalCode: '040 11',
      addressLocality: 'Mesto',
      addressCountry: 'SK',
    },
  })
  expect(club!.name).toBeTruthy()
  // seed: Facebook prázdny, súradnice nevyplnené → bez geo
  expect(club!.sameAs).toEqual(expect.not.arrayContaining([expect.stringContaining('facebook')]))
  expect(club).not.toHaveProperty('geo')
  const hours = club!.openingHoursSpecification as Array<Record<string, string>>
  expect(hours.length).toBeGreaterThan(0)
  for (const h of hours) {
    expect(h.dayOfWeek).toMatch(/^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day$/)
    expect(h.opens < h.closes).toBe(true)
  }
})

test('JSON-LD článku: BlogPosting s povinnými poľami', async ({ page }) => {
  await page.goto('/blog/zapasovy-vecer-od-satne-az-po-ring')
  const post = (await jsonLd(page)).find((d) => d['@type'] === 'BlogPosting')
  expect(post).toMatchObject({
    headline: 'Zápasový večer: od šatne až po ring',
    inLanguage: 'sk-SK',
    publisher: { '@type': 'ExerciseGym', name: 'Gym Starter Muay Thai' },
  })
  // seed: autor „[Meno autora]“ je zástupný text → autorom je klub, nie „[Meno autora]“
  expect(JSON.stringify(post)).not.toMatch(/\[[^\]"]+\]/)
  expect(post!.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  expect(post!.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  expect((post!.image as string[])[0]).toMatch(/^https?:\/\/.+\.jpe?g$/)
  expect(post!.author).toMatchObject({ name: expect.any(String) })
  expect(await page.locator('head meta[property="article:author"]').count()).toBe(0)
})

const CRUMBS: Array<[string, string[]]> = [
  ['/treningy', ['Gym Starter', 'Tréningy']],
  ['/prvy-trening', ['Gym Starter', 'Prvý tréning']],
  ['/blog', ['Gym Starter', 'Blog']],
  [
    '/blog/zapasovy-vecer-od-satne-az-po-ring',
    ['Gym Starter', 'Blog', 'Zápasový večer: od šatne až po ring'],
  ],
]

for (const [path, names] of CRUMBS) {
  test(`JSON-LD ${path}: BreadcrumbList podľa crumbu stránky`, async ({ page }) => {
    await page.goto(path)
    const list = (await jsonLd(page)).find((d) => d['@type'] === 'BreadcrumbList')
    const items = list!.itemListElement as Array<{ position: number; name: string; item: string }>
    expect(items.map((i) => i.name)).toEqual(names)
    expect(items.map((i) => i.position)).toEqual(names.map((_, i) => i + 1))
    expect(new URL(items.at(-1)!.item).pathname).toBe(path)
  })
}

test('JSON-LD /treningy: FAQPage z častých otázok bez zástupných textov', async ({ page }) => {
  await page.goto('/treningy')
  const faq = (await jsonLd(page)).find((d) => d['@type'] === 'FAQPage')
  const questions = faq!.mainEntity as Array<{ name: string; acceptedAnswer: { text: string } }>
  const shown = await page.locator('.faq summary').count()
  expect(questions.length).toBeGreaterThan(0)
  expect(questions.length).toBeLessThanOrEqual(shown)
  for (const q of questions) {
    expect(q.name).not.toContain('[')
    expect(q.acceptedAnswer.text).not.toContain('[')
  }
})

for (const path of ['/tato-stranka-neexistuje', '/blog/neexistujuci-clanok']) {
  test(`404 ${path}: titulok aj po hydratácii, noindex, bez canonical`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res?.status()).toBe(404)
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveTitle('404 — Stránka sa nenašla — Gym Starter')
    const robots = await page.locator('meta[name="robots"]').first().getAttribute('content')
    expect(robots).toContain('noindex')
    expect(await page.locator('link[rel="canonical"]').count()).toBe(0)
  })
}

test('404 neznámej URL: plné HTML zo servera (global-not-found), nie prázdna kostra', async ({
  request,
}) => {
  const res = await request.get('/tato-stranka-neexistuje/hlbsie')
  expect(res.status()).toBe(404)
  const html = await res.text()
  expect(html).not.toContain('id="__next_error__"')
  expect(html).toContain('<html lang="sk"')
  expect(html).toMatch(/<title>404 — Stránka sa nenašla — Gym Starter<\/title>/)
  expect(html).toMatch(/<meta name="robots" content="noindex/)
  expect(html).toMatch(/<h1[^>]*id="h-404"[^>]*>Tu nič nie je\.<\/h1>/)
  expect(html).toContain('href="/treningy"')
})

test('sitemap.xml: verejné stránky a publikované články s lastmod', async ({ request }) => {
  const res = await request.get('/sitemap.xml')
  expect(res.status()).toBe(200)
  const xml = await res.text()
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
  expect(locs.slice(0, 4)).toEqual(['/', '/treningy', '/prvy-trening', '/blog'])
  expect(locs).toContain('/blog/zapasovy-vecer-od-satne-az-po-ring')
  expect(locs.filter((l) => l.startsWith('/blog/'))).toHaveLength(7)
  expect([...xml.matchAll(/<lastmod>/g)]).toHaveLength(locs.length)
  for (const loc of locs) expect(loc).not.toMatch(/admin|api|next|styleguide/)
  for (const loc of locs.slice(0, 5)) expect((await request.get(loc)).status()).toBe(200)
})

test('robots.txt: zákaz API a styleguide, admin a náhľad povolené (noindex hlavička)', async ({
  request,
}) => {
  const text = await (await request.get('/robots.txt')).text()
  for (const path of ['/api', '/_styleguide']) {
    expect(text).toContain(`Disallow: ${path}\n`)
  }
  // Admin a náhľad: crawler musí stiahnuť stránku, aby videl X-Robots-Tag noindex.
  expect(text).not.toMatch(/Disallow: \/(admin|next)/)
  expect(text).toMatch(/Sitemap: https?:\/\/[^/]+\/sitemap\.xml/)
})

/** Vzorka starých URL zo starého webu. */
const REDIRECTS: Array<[string, string]> = [
  ['/about/', '/#klub'],
  ['/kontakt/', '/#kontakt'],
  ['/treneri/', '/#treneri'],
  ['/podujatia/', '/blog'],
  ['/2019/11/26/ultimate-cardio-workout/', '/blog'],
  ['/category/tips-tricks/', '/blog'],
  ['/videos/summer-muay-thai-camp-vol-2/', '/blog'],
  ['/faq-items/', '/treningy'],
  ['/produkt/rukavice/', '/'],
  ['/shop/', '/'],
  ['/my-account', '/'],
]

test('301 zo starého webu: jeden skok na existujúcu stránku', async ({ request }) => {
  for (const [from, to] of REDIRECTS) {
    const res = await request.get(from, { maxRedirects: 0 })
    expect(res.status(), from).toBe(301)
    const location = new URL(res.headers().location, 'http://x')
    expect(location.pathname + location.hash, from).toBe(to)
    const target = await request.get(location.pathname)
    expect(target.status(), to).toBe(200)
  }
})

test('nové stránky s lomkou na konci: 308 bez lomky, bez presmerovania inak', async ({
  request,
}) => {
  for (const path of ['/treningy', '/blog']) {
    const slash = await request.get(`${path}/`, { maxRedirects: 0 })
    expect(slash.status()).toBe(308)
    expect(new URL(slash.headers().location, 'http://x').pathname).toBe(path)
    expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(200)
  }
})

test('admin, API a náhľad: X-Robots-Tag noindex vždy (aj na ostrej doméne)', async ({
  request,
}) => {
  for (const path of ['/admin', '/admin/login', '/api/users/me', '/next/exit-preview']) {
    const res = await request.get(path, { maxRedirects: 0 })
    expect(res.headers()['x-robots-tag'], path).toBe('noindex, nofollow')
  }
})
