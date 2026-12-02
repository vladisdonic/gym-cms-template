import { expect, test } from '@playwright/test'

import { ADMIN, authHeaders, createDraftPost, skipWithoutAdmin } from './admin'
import { call, connect, createKey, skipWithoutMcp } from './mcp'

// Kto upravil: hook zapíše prihláseného používateľa do `updatedBy` (podvrhnutá
// hodnota sa ignoruje), panel ukáže riadok „Upravil“ a verzie autora. Vytvára a maže vlastný
// článok → len desktop.

test.describe('kto upravil', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('autor v paneli a vo verziách, podvrhnutie sa ignoruje', async ({ page, request }) => {
    const headers = await authHeaders(request)
    const me = (await (await request.get('/api/users/me', { headers })).json()) as {
      user: { id: number; name?: string; email: string }
    }
    const name = me.user.name?.trim() || me.user.email.split('@')[0]!
    const post = await createDraftPost(request, headers, { updatedBy: me.user.id + 1000 })

    try {
      const read = await request.get(`/api/posts/${post.id}?draft=true&depth=0`, { headers })
      expect(((await read.json()) as { updatedBy?: number }).updatedBy).toBe(me.user.id)
      const forged = await request.patch(`/api/posts/${post.id}?draft=true`, {
        headers,
        data: { updatedBy: null },
      })
      expect(forged.ok()).toBe(true)
      expect(((await forged.json()) as { doc: { updatedBy?: number } }).doc.updatedBy).toBe(
        me.user.id,
      )

      const login = await page.request.post('/api/users/login', { data: ADMIN })
      expect(login.ok()).toBe(true)
      await page.goto(`/admin/collections/posts/${post.id}`)
      const row = page.locator('.kit-doc-panel [data-row="updated-by"]')
      await expect(row).toContainText('Upravil', { timeout: 30_000 })
      await expect(row).toContainText(name)

      await page.getByRole('tab', { name: 'Verzie' }).click()
      await expect(page.locator('.kit-panel-versions__item').first()).toContainText(name)

      await page.goto(`/admin/collections/posts/${post.id}/versions`)
      await expect(page.locator('.kit-versions__item').first()).toContainText(name)

      // Porovnanie verzií pole autora neukáže (Payload by naplnil e-mail aj editorovi).
      await page.locator('.kit-versions__item').first().click()
      await expect(page.getByText('Porovnať verzie')).toBeVisible({ timeout: 30_000 })
      await expect(page.getByText('Upravil', { exact: true })).toHaveCount(0)
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
    }
  })

  test('endpoint mien len pre prihlásených', async ({ request }) => {
    const anon = await request.get('/api/kit-authors?ids=1')
    expect(anon.status()).toBe(401)
  })

  test('úprava cez MCP kľúč sa pripíše vlastníkovi kľúča', async ({ request, baseURL }) => {
    await skipWithoutMcp(request)
    const headers = await authHeaders(request)
    const me = (await (await request.get('/api/users/me', { headers })).json()) as {
      user: { id: number }
    }
    const key = await createKey(request, headers)
    const slug = `e2e-autor-mcp-${Date.now()}`
    let pageId: number | undefined
    try {
      const client = await connect(baseURL!, key.apiKey)
      const created = await call(client, 'createPages', {
        title: 'Autor cez MCP E2E',
        slug,
        layout: [],
        draft: true,
      })
      expect(created).toContain('created successfully')
      await client.close()
      const found = (await (
        await request.get(`/api/pages?where[slug][equals]=${slug}&draft=true&depth=0`, { headers })
      ).json()) as { docs: Array<{ id: number; updatedBy?: number | null }> }
      pageId = found.docs[0]?.id
      expect(found.docs[0]?.updatedBy).toBe(me.user.id)
    } finally {
      if (pageId) await request.delete(`/api/pages/${pageId}`, { headers })
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })
})
