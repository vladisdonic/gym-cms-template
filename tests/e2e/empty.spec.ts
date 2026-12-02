import { expect, test } from '@playwright/test'

import { ADMIN, skipWithoutAdmin } from './admin'

// Prázdne stavy zoznamov:
// hľadanie bez výsledku ukáže stav kitu namiesto Payloadu; „Zrušiť hľadanie“ vráti zoznam.

test.describe('prázdne stavy zoznamov', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('hľadanie bez výsledku: stav kitu, Zrušiť hľadanie vráti zoznam aj po obnovení', async ({
    page,
  }) => {
    expect((await page.request.post('/api/users/login', { data: ADMIN })).ok()).toBe(true)
    await page.goto('/admin/collections/trainers?search=xqzzy-nic')
    await page.waitForLoadState('networkidle')

    const empty = page.locator('.kit-empty')
    await expect(empty).toContainText('Nič sme nenašli pre „xqzzy-nic“')
    await expect(page.locator('.no-results')).toBeHidden()
    await expect(empty.getByRole('button', { name: 'Hľadať všade' })).toBeVisible()

    await empty.getByRole('button', { name: 'Zrušiť hľadanie' }).click()
    await expect(empty).toHaveCount(0)
    await expect(page).not.toHaveURL(/search=xqzzy/)
    await page.reload()
    await page.waitForLoadState('networkidle')
    await expect(page.locator('.kit-empty')).toHaveCount(0)
  })

  test('Hľadať všade otvorí ⌘K s dotazom; filter bez výsledku zruší Zrušiť filter', async ({
    page,
  }) => {
    expect((await page.request.post('/api/users/login', { data: ADMIN })).ok()).toBe(true)
    await page.goto('/admin/collections/fighters?search=Neexistujuci')
    await page.waitForLoadState('networkidle')
    await page.locator('.kit-empty').getByRole('button', { name: 'Hľadať všade' }).click()
    await expect(page.locator('.kit-cmd input')).toHaveValue('Neexistujuci')
    await page.keyboard.press('Escape')

    await page.goto('/admin/collections/trainers?where[or][0][and][0][name][equals]=nikto')
    await page.waitForLoadState('networkidle')
    const empty = page.locator('.kit-empty')
    await expect(empty).toContainText('Filtru nezodpovedá žiadny záznam')
    await empty.getByRole('button', { name: 'Zrušiť filter' }).click()
    await expect(empty).toHaveCount(0)
    await expect(page).not.toHaveURL(/where/)
  })
})
