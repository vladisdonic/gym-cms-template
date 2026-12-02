import { expect, test } from '@playwright/test'

// Smoke testy: frontend odpovedá a admin sa načíta po slovensky. Vyžaduje bežiacu DB.
test('homepage odpovedá', async ({ page }) => {
  const res = await page.goto('/')
  expect(res?.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk')
})

test('admin je po slovensky', async ({ page }) => {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/(login|create-first-user)/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk')
})

// Favicon z loga: src/app/favicon.ico, icon.png, apple-icon.png (scripts/favicon.ts).
test('favicon: odkazy v <head> vedú na existujúce obrázky, žiadna 404', async ({ page }) => {
  const missing: string[] = []
  page.on('response', (r) => r.status() === 404 && missing.push(r.url()))
  await page.goto('/treningy')
  const hrefs = await page
    .locator('head link[rel="icon"], head link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((l) => (l as HTMLLinkElement).href))
  expect(hrefs.map((h) => new URL(h).pathname).sort()).toEqual([
    '/apple-icon.png',
    '/favicon.ico',
    '/icon.png',
  ])
  for (const href of [...hrefs, new URL('/favicon.ico', page.url()).href]) {
    const res = await page.request.get(href)
    expect(res.status(), href).toBe(200)
    expect(res.headers()['content-type'], href).toMatch(/^image\//)
  }
  expect(missing).toEqual([])
})
