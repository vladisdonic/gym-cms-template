import { expect, type Page, test } from '@playwright/test'

import {
  ADMIN,
  authHeaders,
  createDraftPost,
  IFRAME,
  openWithPreview,
  skipWithoutAdmin,
} from './admin'

// Živý náhľad v adminovi (PR #3 + A4): vedľa editora iframe so skutočnou stránkou v draftMode.
// Článok sa obnoví po autosave konceptu, stránka (global bez draftov) po uložení. Rám kitu má
// lištu s adresou, stav „Naživo“ a prepínač zariadení. Testy s adminom menia DB → len desktop;
// bez E2E_ADMIN_* sa preskočia (v CI nebežia). Pomocníci sú v `admin.ts` (zdieľa ich A5).

test('živý náhľad ukáže koncept a po úprave titulku sa obnoví', async ({ page, request }) => {
  skipWithoutAdmin()
  const headers = await authHeaders(request)
  const post = await createDraftPost(request, headers)

  try {
    const frame = await openWithPreview(page, `/admin/collections/posts/${post.id}`)
    await expect(frame.getByRole('heading', { level: 1 })).toHaveText(post.title, {
      timeout: 30_000,
    })
    await expect(frame.locator('.preview-bar')).toContainText('Náhľad konceptu')
    // Lišta kitu ukazuje adresu, na ktorej iframe naozaj je (po presmerovaní z /next/preview).
    await expect(page.locator('.kit-lp__path')).toHaveText(`/blog/${post.slug}`)

    const changed = `${post.title} upravený`
    await page.locator('#field-title').fill(changed)
    await expect(frame.getByRole('heading', { level: 1 })).toHaveText(changed, { timeout: 30_000 })
  } finally {
    await request.delete(`/api/posts/${post.id}`, { headers })
  }
})

test('prepínač zariadení vykreslí web v šírke 1440 / 768 / 390', async ({ page, request }) => {
  skipWithoutAdmin()
  const headers = await authHeaders(request)
  const post = await createDraftPost(request, headers)

  try {
    const frame = await openWithPreview(page, `/admin/collections/posts/${post.id}`)
    const devices = page.getByRole('radiogroup', { name: 'Zariadenie' })
    const width = () => frame.locator('html').evaluate(() => window.innerWidth)

    for (const [label, px] of [
      ['Tablet', 768],
      ['Mobil', 390],
      ['Počítač', 1440],
    ] as const) {
      const button = devices.getByRole('radio', { name: label })
      await button.click()
      await expect(button).toHaveAttribute('aria-checked', 'true')
      await expect.poll(width, { message: label }).toBe(px)
    }
    // Počítač sa do plochy zmenší (mierka < 1), nikdy nepretečie.
    const box = await page.locator(IFRAME).boundingBox()
    const stage = await page.locator('.kit-lp__stage').boundingBox()
    expect(box!.width).toBeLessThanOrEqual(stage!.width)
  } finally {
    await request.delete(`/api/posts/${post.id}`, { headers })
  }
})

test('stránka (global) sa v náhľade obnoví po uložení', async ({ page, request }) => {
  skipWithoutAdmin()
  const headers = await authHeaders(request)
  const before = await request.get('/api/globals/home?depth=0', { headers })
  const { hero } = (await before.json()) as { hero: { lede: string } }
  const changed = `${hero.lede} E2E ${Date.now()}`

  try {
    const frame = await openWithPreview(page, '/admin/globals/home')
    await expect(page.locator('.kit-lp__path')).toHaveText('/')
    await expect(frame.locator('.hero-lede')).toHaveText(hero.lede, { timeout: 30_000 })

    await page.locator('#field-hero__lede').fill(changed)
    // Globaly nemajú drafty (autosave by menil schému) → náhľad sa zmení až po uložení.
    await page.locator('#action-save').click()
    await expect(frame.locator('.hero-lede')).toHaveText(changed, { timeout: 30_000 })
  } finally {
    await request.post('/api/globals/home', { headers, data: { hero: { lede: hero.lede } } })
  }
})

test('mimo draft módu web nenačíta live-preview skript', async ({ browser }) => {
  skipWithoutAdmin()
  const scripts = async (page: Page, path: string) => {
    const bodies: Promise<string>[] = []
    page.on('response', (res) => {
      if (res.request().resourceType() === 'script') bodies.push(res.text().catch(() => ''))
    })
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    return (await Promise.all(bodies)).join('\n')
  }

  // Bez draftMode: verejný návštevník.
  const visitor = await browser.newContext()
  const publicJs = await scripts(await visitor.newPage(), '/')
  await visitor.close()
  expect(publicJs).not.toContain('payload-live-preview')

  // Kontrola testu: v draftMode (náhľad z adminu) sa skript načíta.
  const editor = await browser.newContext()
  const login = await editor.request.post('/api/users/login', { data: ADMIN })
  expect(login.ok()).toBe(true)
  const draftJs = await scripts(await editor.newPage(), '/next/preview?page=home')
  await editor.close()
  expect(draftJs).toContain('payload-live-preview')
})
