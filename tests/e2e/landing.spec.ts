import { type APIRequestContext, expect, test } from '@playwright/test'

import { authHeaders, lexicalParagraph, openWithPreview, skipWithoutAdmin } from './admin'

// Landing stránky z blokov. Ukážková stránka je
// zo seedu; testy s adminom (koncept, rezervovaný slug, živý náhľad) menia DB → len desktop,
// bez E2E_ADMIN_* sa preskočia.

const SEED_PATH = '/ukazkova-stranka'

test('ukážková stránka: bloky ako sekcie v main, striedanie glow, bez chýb', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))

  const res = await page.goto(SEED_PATH)
  expect(res?.status()).toBe(200)

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Nadpis akcie')
  // Každý blok je jedna sekcia, priame dieťa <main>; glow r, l, r …
  const sections = page.locator('main#obsah > section')
  await expect(sections).toHaveCount(3)
  expect(await sections.evaluateAll((els) => els.map((e) => e.className))).toEqual([
    'glow-r wrap ph',
    'glow-l sec-text',
    'glow-r sec-cta',
  ])
  expect(await page.locator('main#obsah > :not(section)').count()).toBe(0)

  // Tlačidlá: prvé plné, druhé obrysové; odkazy z CMS.
  const heroBtns = page.locator('.ph-btns .btn')
  await expect(heroBtns).toHaveCount(2)
  await expect(heroBtns.first()).toHaveClass(/btn-solid/)
  await expect(heroBtns.first()).toHaveAttribute('href', '/prvy-trening')
  await expect(page.locator('.sec-cta .btn-solid')).toHaveAttribute('href', '/prvy-trening')

  // Bez zväčšenia vodorovne (390 px aj desktop).
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflow).toBe(false)
  expect(errors).toEqual([])
})

test('neexistujúca stránka a rezervovaný slug → 404', async ({ page }) => {
  expect((await page.goto('/neexistujuca-stranka-e2e'))?.status()).toBe(404)
  // Staré URL webu presmerujú (301), statické routy majú prednosť pred /[slug].
  expect((await page.goto('/treningy'))?.status()).toBe(200)
})

test('sitemap obsahuje publikovanú stránku', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  expect(xml).toContain(`${SEED_PATH}</loc>`)
})

const mediaId = async (request: APIRequestContext, headers: Record<string, string>) => {
  const res = await request.get('/api/media?limit=1&depth=0&where[mimeType][like]=image', {
    headers,
  })
  return ((await res.json()) as { docs: Array<{ id: number }> }).docs[0].id
}

const pageData = (slug: string, title: string, image: number) => ({
  title,
  slug,
  generateSlug: false,
  layout: [
    {
      blockType: 'pageHeader',
      crumb: 'E2E',
      title,
      lede: 'Úvod E2E stránky.',
      image: { image },
    },
    { blockType: 'text', title: 'Sekcia E2E', content: lexicalParagraph('Odsek E2E.') },
  ],
})

test.describe('admin', () => {
  test('rezervovaný slug sa nedá uložiť', async ({ request }) => {
    skipWithoutAdmin()
    const headers = await authHeaders(request)
    const res = await request.post('/api/pages', {
      headers,
      data: { ...pageData('treningy', 'E2E rezervovaný', await mediaId(request, headers)) },
    })
    expect(res.status()).toBe(400)
    expect(await res.text()).toContain('obsadená')
  })

  test('koncept: nie je verejný, živý náhľad ho ukáže a klik otvorí pole', async ({
    page,
    request,
  }) => {
    skipWithoutAdmin()
    const headers = await authHeaders(request)
    const stamp = Date.now()
    const slug = `e2e-landing-${stamp}`
    const title = `E2E landing ${stamp}`
    const created = await request.post('/api/pages?draft=true', {
      headers,
      data: { ...pageData(slug, title, await mediaId(request, headers)), _status: 'draft' },
    })
    expect(created.ok(), await created.text()).toBe(true)
    const { doc } = (await created.json()) as { doc: { id: number } }

    try {
      // Verejne koncept nie je (bez draftMode).
      const anon = await page.context().browser()!.newContext()
      expect((await (await anon.newPage()).goto(`/${slug}`))?.status()).toBe(404)
      await anon.close()

      const frame = await openWithPreview(page, `/admin/collections/pages/${doc.id}`)
      const h1 = frame.locator('h1[data-field="layout.0.title"]')
      await expect(h1).toHaveText(title, { timeout: 30_000 })
      await expect(h1).toHaveAttribute('data-field-doc', `pages:${doc.id}`)
      await expect(frame.locator('.preview-bar')).toContainText('Náhľad konceptu')
      await expect(page.locator('.kit-lp__path')).toHaveText(`/${slug}`)

      await h1.click()
      await expect(page.locator('#field-layout__0__title')).toBeFocused()
    } finally {
      await request.delete(`/api/pages/${doc.id}`, { headers })
    }
  })
})
