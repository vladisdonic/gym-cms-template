import { expect, test } from '@playwright/test'

import { ADMIN, authHeaders, createDraftPost, skipWithoutAdmin } from './admin'

// „Použité na webe“: endpoint kitu a zoznam v paneli. Ráta sa len verzia na
// webe — koncept článku fotku „nepoužíva“, publikovaný áno. Vytvára a maže vlastnú fotku
// a článok → len desktop.

type Usage = { total: number; items: { title: string; where: string[]; href: string }[] }

test.describe('použité na webe', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('bez prihlásenia 401, iná kolekcia 404', async ({ request }) => {
    expect((await request.get('/api/kit-usage/media/1')).status()).toBe(401)
    const headers = await authHeaders(request)
    expect((await request.get('/api/kit-usage/users/1', { headers })).status()).toBe(404)
  })

  test('koncept sa nepočíta, publikovaný článok áno; zoznam v paneli fotky', async ({
    page,
    request,
  }) => {
    const headers = await authHeaders(request)
    // Vlastná fotka (kópia existujúcej), aby ju nepoužívalo nič zo seedu.
    const source = (await (await request.get('/api/media?limit=1&depth=0', { headers })).json())
      .docs[0] as { url: string; filename: string }
    const file = await (await request.get(source.url)).body()
    const upload = await request.post('/api/media', {
      headers,
      multipart: {
        file: { name: `e2e-usage-${Date.now()}.jpg`, mimeType: 'image/jpeg', buffer: file },
        _payload: JSON.stringify({ alt: 'E2E použité na webe', archiveTone: false }),
      },
    })
    expect(upload.ok(), await upload.text()).toBe(true)
    const media = ((await upload.json()) as { doc: { id: number } }).doc
    const post = await createDraftPost(request, headers, { cover: { image: media.id } })
    const usage = async () =>
      (await (await request.get(`/api/kit-usage/media/${media.id}`, { headers })).json()) as Usage

    try {
      expect(await usage()).toEqual({ total: 0, items: [] })

      const publish = await request.patch(`/api/posts/${post.id}`, {
        headers,
        data: { _status: 'published' },
      })
      expect(publish.ok(), await publish.text()).toBe(true)
      const after = await usage()
      expect(after.total).toBe(1)
      expect(after.items[0]).toMatchObject({
        title: post.title,
        where: ['Úvodná fotka'],
        href: `/admin/collections/posts/${post.id}`,
      })

      const login = await page.request.post('/api/users/login', { data: ADMIN })
      expect(login.ok()).toBe(true)
      await page.goto(`/admin/collections/media/${media.id}`)
      const list = page.locator('.kit-usage')
      await expect(list).toContainText('Použité na webe · 1', { timeout: 30_000 })
      await list.getByRole('link', { name: new RegExp(post.title) }).click()
      await expect(page).toHaveURL(new RegExp(`/admin/collections/posts/${post.id}`))
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
      await request.delete(`/api/media/${media.id}`, { headers })
    }
  })
})
