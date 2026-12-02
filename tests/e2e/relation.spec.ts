import { expect, test } from '@playwright/test'

import { ADMIN, authHeaders, skipWithoutAdmin } from './admin'

// Hover karta na vzťahu: tréner v termíne rozvrhu. Dočasne priradí trénera
// jednému termínu a na konci vráti pôvodnú hodnotu → len desktop.

test.describe('hover karta na vzťahu', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('myš: karta s menom a počtom termínov; klik otvorí zoznam bez karty; Esc', async ({
    page,
    request,
  }) => {
    const headers = await authHeaders(request)
    const slot = (
      (await (await request.get('/api/schedule-slots?limit=1&depth=0&sort=id', { headers })).json())
        .docs as { id: number; trainer: number | null }[]
    )[0]!
    const trainer = (
      (await (await request.get('/api/trainers?limit=1&depth=0&sort=id', { headers })).json())
        .docs as { id: number; name: string }[]
    )[0]!
    const set = (value: number | null) =>
      request.patch(`/api/schedule-slots/${slot.id}`, { headers, data: { trainer: value } })
    expect((await set(trainer.id)).ok()).toBe(true)

    try {
      const login = await page.request.post('/api/users/login', { data: ADMIN })
      expect(login.ok()).toBe(true)
      await page.goto(`/admin/collections/schedule-slots/${slot.id}`)
      const field = page.locator('.kit-relation').filter({ has: page.locator('#field-trainer') })
      const value = field.locator('.rs__value-container--has-value')
      await expect(value).toBeVisible({ timeout: 30_000 })
      const card = page.locator('.kit-relation-card')

      await value.hover()
      await expect(card).toBeVisible()
      await expect(card).toContainText(trainer.name)
      await expect(card).toContainText(/Termíny rozvrhu · \d+/)

      // Myš preč → karta zmizne.
      await page.mouse.move(5, 5)
      await expect(card).toBeHidden()

      // Klik do poľa otvorí zoznam možností, karta ho nezakryje.
      await field.locator('.dropdown-indicator').click()
      await expect(page.locator('.rs__menu')).toBeVisible()
      await page.waitForTimeout(600)
      await expect(card).toBeHidden()
      await page.keyboard.press('Escape')

      // Klávesnica: fokus poľa → karta ako popis; Esc ju zavrie, fokus ostane.
      await page.locator('body').click({ position: { x: 5, y: 5 } })
      // Fokus hneď po kliknutí kartu neotvára (otvára sa zoznam) → ako pri Tabe o chvíľu.
      await page.waitForTimeout(900)
      const input = field.locator('input').first()
      await input.focus()
      await expect(card).toBeVisible()
      await expect(input).toHaveAttribute('aria-describedby', (await card.getAttribute('id'))!)
      await page.keyboard.press('Escape')
      await expect(card).toBeHidden()
      await expect(input).toBeFocused()

      // Myš z hodnoty cez medzeru na odkaz „Otvoriť“ → karta ostane, klik otvorí trénera.
      await value.hover()
      const open = card.locator('.kit-relation-card__open')
      await expect(open).toBeVisible()
      const box = (await open.boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 })
      await open.click()
      await expect(page).toHaveURL(new RegExp(`/admin/collections/trainers/${trainer.id}$`))
    } finally {
      await set(slot.trainer)
    }
  })
})
