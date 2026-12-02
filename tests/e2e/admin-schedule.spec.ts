import { expect, test } from '@playwright/test'

import { ADMIN, skipWithoutAdmin } from './admin'

// Týždenný pohľad na rozvrh v admine (src/components/admin/schedule/). Bez E2E_ADMIN_* sa
// preskočí (v CI nebeží); tento test DB nemení.

const DAYS = ['Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota', 'Nedeľa']

test('rozvrh: týždeň po dňoch, prepínač na tabuľku a úprava termínu v drawri', async ({ page }) => {
  skipWithoutAdmin()
  const login = await page.request.post('/api/users/login', { data: ADMIN })
  expect(login.ok()).toBe(true)
  await page.goto('/admin/collections/schedule-slots')
  // Predvolené zobrazenie (voľba z minulého behu je v localStorage).
  await page.evaluate(() => window.localStorage.removeItem('gg-schedule-view'))
  await page.reload()

  const week = page.locator('.gg-week')
  await expect(week).toBeVisible({ timeout: 30_000 })
  await expect(week.getByRole('heading', { level: 2 })).toHaveText(
    DAYS.map((d) => new RegExp(`^${d}`)),
  )
  // Hľadanie a stránkovanie Payloadu v týždni nie sú.
  await expect(page.locator('.list-controls')).toBeHidden()

  // Klik na termín otvorí drawer úpravy, zavretie vráti týždeň.
  const card = week.locator('.gg-slot').first()
  const name = (await card.locator('.gg-slot__name').textContent()) ?? ''
  await card.click()
  const drawer = page.locator('.doc-drawer')
  await expect(drawer).toBeVisible({ timeout: 30_000 })
  await expect(drawer.locator('#field-weekday')).toBeVisible()
  await expect(drawer).toContainText(name)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()

  // Tabuľka = zoznam Payloadu; voľba sa pamätá aj po obnovení.
  await page.getByRole('radio', { name: 'Tabuľka' }).click()
  await expect(week).toBeHidden()
  await expect(page.locator('.table table')).toBeVisible()
  await page.reload()
  await expect(page.locator('.table table')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('radio', { name: 'Týždeň' }).click()
  await expect(week).toBeVisible()
})
