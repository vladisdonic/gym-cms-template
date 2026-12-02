import { expect, type Page, test } from '@playwright/test'

import { ADMIN, setListView, skipWithoutAdmin } from './admin'

// Regresia: riadok nad zoznamom (prepínač Galéria/Tabuľka, Týždeň/Tabuľka) ide cez celú
// šírku a zakrýval „Stĺpce“ a „Filtre“ Payloadu — kliky na ne nešli (Články, Rozvrh).
// V pracovnej ploche kitu (Články, ) sú Filtre Payloadu nahradené čipmi „+ Filter“,
// takže tam sa overujú Stĺpce a to, že Filtre sú skryté.

const login = async (page: Page) => {
  const res = await page.request.post('/api/users/login', { data: ADMIN })
  expect(res.ok()).toBe(true)
}

const expectControlsClickable = async (page: Page, { where = true } = {}) => {
  await page.locator('.list-controls__toggle-columns').click({ timeout: 5_000 })
  await expect(page.locator('.list-controls__columns')).toBeVisible()
  if (!where) {
    await expect(page.locator('.list-controls__toggle-where')).toBeHidden()
    return
  }
  await page.locator('.list-controls__toggle-where').click({ timeout: 5_000 })
  await expect(page.locator('.list-controls__where')).toBeVisible()
}

test.describe('riadok nad zoznamom nezakrýva Stĺpce a Filtre', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('Články v tabuľke', async ({ page }) => {
    await login(page)
    await setListView(page, 'table')
    await page.goto('/admin/collections/posts')
    await expect(page.locator('.kit-list-toolbar')).toBeVisible()
    await page.waitForLoadState('networkidle')
    await expectControlsClickable(page, { where: false })
  })

  test('Rozvrh v tabuľke', async ({ page }) => {
    await login(page)
    await page.addInitScript(() => localStorage.setItem('gg-schedule-view', 'table'))
    await page.goto('/admin/collections/schedule-slots')
    await expect(page.locator('.kit-list-toolbar')).toBeVisible()
    await page.waitForLoadState('networkidle')
    await expectControlsClickable(page)
  })
})
