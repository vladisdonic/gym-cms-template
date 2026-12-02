import { expect, test } from '@playwright/test'

import { ADMIN, skipWithoutAdmin } from './admin'

// Bočný panel: priečinky
// Stránky webu / O klube / Akcie si pamätajú otvorenie (preferences `kit-nav-folders`).
// Mení preferencie používateľa → len desktop, na konci ich vráti.

const PREFERENCE = '/api/payload-preferences/kit-nav-folders'
const origin = () => new URL(test.info().project.use.baseURL ?? 'http://localhost:3000').origin

test.describe('priečinky bočného panela', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('otvorený priečinok ostane otvorený po obnovení; stránka v priečinku ho otvorí', async ({
    page,
  }) => {
    expect((await page.request.post('/api/users/login', { data: ADMIN })).ok()).toBe(true)
    const headers = { Origin: origin() }
    await page.request.delete(PREFERENCE, { headers })

    try {
      await page.goto('/admin')
      await page.waitForLoadState('networkidle')
      const nav = page.locator('.template-default--nav-open')
      if (!(await nav.count()))
        await page.locator('.template-default__nav-toggler-wrapper button').click()

      const events = page.locator('details.kit-nav__folder', { hasText: 'Akcie' })
      await expect(events).not.toHaveAttribute('open')
      await events.locator('summary').click()
      await expect(events).toHaveAttribute('open')
      await expect(events.getByRole('link', { name: 'Turnaj' })).toBeVisible()

      await expect
        .poll(async () => {
          const body = await (await page.request.get(PREFERENCE, { headers })).text()
          return (JSON.parse(body) as { value?: Record<string, boolean> })?.value?.Akcie
        })
        .toBe(true)
      await page.reload()
      await expect(page.locator('details.kit-nav__folder', { hasText: 'Akcie' })).toHaveAttribute(
        'open',
      )

      // Cenník je v priečinku Stránky webu → na jeho stránke je priečinok otvorený
      await page.goto('/admin/globals/pricing')
      const web = page.locator('details.kit-nav__folder', { hasText: 'Stránky webu' })
      await expect(web).toHaveAttribute('open')
      await expect(page.locator('.kit-doc-header')).toContainText('Stránky webu')
    } finally {
      await page.request.delete(PREFERENCE, { headers })
    }
  })
})
