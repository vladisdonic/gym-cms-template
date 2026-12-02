import { expect, test } from '@playwright/test'

import { ADMIN, authHeaders, createDraftPost, skipWithoutAdmin } from './admin'

// Výrez fotky klikom: klik do titulnej fotky článku zapíše `cover.position`,
// koncept sa uloží (autosave) a po načítaní ostane; „Na stred“ výrez vymaže. Vytvára a maže
// vlastný článok → len desktop.

test.describe('výrez fotky klikom', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('klik zapíše výrez, ostane po uložení; Na stred ho vymaže', async ({ page, request }) => {
    const headers = await authHeaders(request)
    const post = await createDraftPost(request, headers)

    try {
      const login = await page.request.post('/api/users/login', { data: ADMIN })
      expect(login.ok()).toBe(true)
      await page.goto(`/admin/collections/posts/${post.id}`)
      const cover = page.locator('#field-cover')
      const input = page.locator('#field-cover__position')
      const picker = cover.locator('.kit-position')
      await cover.scrollIntoViewIfNeeded()
      await expect(picker).toBeVisible({ timeout: 30_000 })

      // Klik až po načítaní obrázka (inak má rám nulovú výšku).
      const img = picker.locator('.kit-media-focal__image')
      await expect
        .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
        .toBeGreaterThan(0)
      await img.scrollIntoViewIfNeeded()
      const box = (await img.boundingBox())!
      await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.8)
      await expect(input).toHaveValue(/^\d{1,3}% \d{1,3}%$/)
      const value = await input.inputValue()
      const [x, y] = value.split(' ').map((v) => parseInt(v, 10)) as [number, number]
      expect(Math.abs(x - 20)).toBeLessThanOrEqual(2)
      expect(Math.abs(y - 80)).toBeLessThanOrEqual(2)

      // Autosave konceptu, potom načítať znova.
      await expect
        .poll(async () => {
          const res = await request.get(`/api/posts/${post.id}?draft=true&depth=0`, { headers })
          return ((await res.json()) as { cover?: { position?: string } }).cover?.position
        })
        .toBe(value)
      await page.reload()
      await cover.scrollIntoViewIfNeeded()
      await expect(input).toHaveValue(value)
      await expect(picker.locator('.kit-media-focal__handle')).toHaveAttribute(
        'style',
        new RegExp(`left: ${x}%; top: ${y}%`),
      )

      await picker.getByRole('button', { name: 'Na stred' }).click()
      await expect(input).toHaveValue('')
      await expect(picker.locator('.kit-media-focal__handle')).toHaveAttribute(
        'style',
        /left: 50%; top: 50%/,
      )
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
    }
  })
})
