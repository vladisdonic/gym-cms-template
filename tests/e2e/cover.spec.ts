import { expect, test } from '@playwright/test'

import { ADMIN, authHeaders, createDraftPost, skipWithoutAdmin } from './admin'

// Titulná fotka nad titulkom článku: fotka s výrezom poľa `cover.position`,
// „Upraviť výrez“ zapíše výrez do poľa v paneli, „Zmeniť“ otvorí knižnicu Médií.
// Vytvára a maže vlastný článok → len desktop.

test.describe('titulná fotka nad titulkom', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('výrez na fotke, úprava výrezu, výber z Médií', async ({ page, request }) => {
    const headers = await authHeaders(request)
    const post = await createDraftPost(request, headers)
    const patch = await request.patch(`/api/posts/${post.id}?draft=true`, {
      headers,
      data: { cover: { position: '50% 20%' } },
    })
    expect(patch.ok(), await patch.text()).toBe(true)

    try {
      const login = await page.request.post('/api/users/login', { data: ADMIN })
      expect(login.ok()).toBe(true)
      await page.goto(`/admin/collections/posts/${post.id}`)
      const cover = page.locator('.kit-doc-cover')
      const image = cover.locator('.kit-doc-cover__image')
      await expect(image).toBeVisible({ timeout: 30_000 })
      // Nad titulkom, výrez ako na webe.
      const order = await page.evaluate(() => {
        const c = document.querySelector('.kit-doc-cover')
        const t = document.querySelector('.kit-writing__title')
        return c && t ? c.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING : 0
      })
      expect(order).toBeTruthy()
      await expect(image).toHaveCSS('object-position', '50% 20%')

      await cover.getByRole('button', { name: 'Upraviť výrez' }).click()
      const picker = cover.locator('.kit-position .kit-media-focal__image')
      await expect
        .poll(() => picker.evaluate((el: HTMLImageElement) => el.naturalWidth))
        .toBeGreaterThan(0)
      await picker.scrollIntoViewIfNeeded()
      const box = (await picker.boundingBox())!
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.9)
      await expect(image).toHaveCSS('object-position', /50% (8[89]|9[0-2])%/)
      await expect(page.locator('#field-cover__position')).toHaveValue(/^50% (8[89]|9[0-2])%$/)
      await cover.getByRole('button', { name: 'Hotovo' }).click()

      await cover.getByRole('button', { name: 'Zmeniť' }).click()
      await expect(page.getByRole('heading', { name: 'Médiá' }).last()).toBeVisible()
      await page.keyboard.press('Escape')
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
    }
  })
})
