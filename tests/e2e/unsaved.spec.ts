import { expect, test } from '@playwright/test'

import { ADMIN, authHeaders, createDraftPost, skipWithoutAdmin } from './admin'

// Lišta neuložených zmien a hlavička dokumentu (konzistencia D2/D3):
// zmena → lišta → Zahodiť vráti uloženú hodnotu; Uložiť uloží a lišta zmizne; drobčeky
// vedú do zoznamu a pýtajú sa pred odchodom. Vytvára a maže trénera → len desktop.

test.describe('lišta neuložených zmien', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('tréner: Zahodiť vráti uloženú hodnotu, Uložiť uloží, stav v hlavičke', async ({
    page,
    request,
  }) => {
    const headers = await authHeaders(request)
    const created = await request.post('/api/trainers', {
      headers,
      data: { name: 'E2E Lišta', role: 'Pôvodná rola' },
    })
    expect(created.ok(), await created.text()).toBe(true)
    const { doc } = (await created.json()) as { doc: { id: number } }

    try {
      expect((await page.request.post('/api/users/login', { data: ADMIN })).ok()).toBe(true)
      await page.goto(`/admin/collections/trainers/${doc.id}`)
      await page.waitForLoadState('networkidle')

      const header = page.locator('.kit-doc-header')
      await expect(header.getByRole('link', { name: 'Tréneri' })).toBeVisible()
      await expect(header.locator('[aria-current="page"]')).toHaveText('E2E Lišta')
      await expect(page.locator('.kit-doc-heading__title')).toHaveText('E2E Lišta')
      await expect(page.locator('.kit-save-state')).toContainText('Uložené')

      const role = page.locator('#field-role')
      const bar = page.locator('.kit-unsaved')
      await expect(bar).toHaveCount(0)

      await role.fill('Zmenená rola')
      await expect(bar).toBeVisible()
      await expect(page.locator('.kit-save-state')).toHaveText('Neuložené zmeny')
      await bar.getByRole('button', { name: 'Zahodiť' }).click()
      await expect(bar).toHaveCount(0)
      await expect(role).toHaveValue('Pôvodná rola')

      await role.fill('Nová rola')
      await bar.getByRole('button', { name: /Uložiť/ }).click()
      await expect(bar).toHaveCount(0)
      await expect(page.locator('.kit-save-state')).toContainText('Uložené')
      const saved = await request.get(`/api/trainers/${doc.id}`, { headers })
      expect(((await saved.json()) as { role: string }).role).toBe('Nová rola')

      // Zahodiť po uložení vráti novú uloženú hodnotu, nie hodnotu z načítania stránky
      await role.fill('Ešte iná rola')
      await bar.getByRole('button', { name: 'Zahodiť' }).click()
      await expect(role).toHaveValue('Nová rola')

      // Drobček je odkaz → Payload sa pred odchodom z rozpísaného záznamu opýta
      await role.fill('Rozpísané')
      await header.getByRole('link', { name: 'Tréneri' }).click()
      await expect(page.locator('#leave-without-saving')).toBeVisible()
    } finally {
      await request.delete(`/api/trainers/${doc.id}`, { headers })
    }
  })

  test('článok s automatickým ukladaním: pri písaní bez lišty, stav „Ukladá sa…“ → „Uložené“', async ({
    page,
    request,
  }) => {
    const headers = await authHeaders(request)
    const post = await createDraftPost(request, headers)
    try {
      expect((await page.request.post('/api/users/login', { data: ADMIN })).ok()).toBe(true)
      await page.goto(`/admin/collections/posts/${post.id}`)
      await page.waitForLoadState('networkidle')
      await expect(page.locator('.kit-doc-header')).toBeVisible()

      await page.locator('.kit-doc-title textarea').first().click()
      await page.keyboard.press('End')
      await page.keyboard.type(' autosave')
      await expect(page.locator('.kit-save-state')).toContainText('Uložené', { timeout: 10_000 })
      await expect(page.locator('.kit-unsaved')).toHaveCount(0)
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
    }
  })

  test('Úvod s textovým editorom: Zahodiť znovu načíta dokument bez dialógu prehliadača', async ({
    page,
    request,
  }) => {
    const dialogs: string[] = []
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.type())
      await dialog.dismiss()
    })
    // Payload si pamätá otvorenú záložku (preferences) → po teste vrátiť pôvodnú (live-preview.spec ráta s Úvodom)
    const headers = await authHeaders(request)
    const PREF = '/api/payload-preferences/global-home'
    const saved = await request.get(PREF, { headers })
    const prefValue = saved.ok() ? ((await saved.json()) as { value?: unknown }).value : undefined
    try {
      expect((await page.request.post('/api/users/login', { data: ADMIN })).ok()).toBe(true)
      await page.goto('/admin/globals/home')
      await page.waitForLoadState('networkidle')

      // Textový editor (Lexical) je v záložke „Príbeh klubu“ Úvodu
      const editor = page.locator('.rich-text-lexical [contenteditable="true"]:visible').first()
      const storyTab = page.locator('.tabs-field__tab-button', { hasText: 'Príbeh klubu' })
      await storyTab.click()
      await expect(editor).toBeVisible()
      const before = await editor.innerText()
      await editor.click()
      await page.keyboard.type('NEULOŽENÉ')
      const bar = page.locator('.kit-unsaved')
      await expect(bar).toBeVisible()

      await bar.getByRole('button', { name: 'Zahodiť' }).click()
      await page.waitForLoadState('networkidle')
      await storyTab.click()
      await expect(editor).toHaveText(before)
      await expect(bar).toHaveCount(0)
      expect(dialogs).toEqual([])
    } finally {
      await request.post(PREF, { headers, data: { value: prefValue ?? {} } })
    }
  })

  test('zásuvka zo zoznamu (Rozvrh) je bez hlavičky kitu a bez lišty', async ({ page }) => {
    // Zásuvka otvorená zo zoznamu má hĺbku 1 ako hlavný dokument — rozhoduje `drawerSlug`.
    expect((await page.request.post('/api/users/login', { data: ADMIN })).ok()).toBe(true)
    await page.goto('/admin/collections/schedule-slots')
    await page.waitForLoadState('networkidle')
    await page.locator('.gg-week__add').first().click()
    const drawer = page.locator('.doc-drawer')
    await expect(drawer.locator('#field-note')).toBeVisible({ timeout: 30_000 })
    await drawer.locator('#field-note').fill('E2E zásuvka')
    await expect(drawer.locator('.kit-doc-header, .kit-doc-heading, .kit-save-state')).toHaveCount(
      0,
    )
    await expect(page.locator('.kit-unsaved')).toHaveCount(0)
  })
})
