import { expect, type Page, test } from '@playwright/test'

import { ADMIN, authHeaders, createDraftPost, skipWithoutAdmin } from './admin'

// Panel dokumentu so záložkami: polia bočného panela ostávajú vo formulári,
// neaktívnu záložku skryje CSS; chyba po uložení prepne na záložku s chybou (aj opakovane),
// field-focus pred otvorením poľa prepne záložku. Vytvára a maže vlastný článok → len desktop.

const panel = (page: Page) => page.locator('.kit-panel')

const open = async (page: Page, id: number) => {
  const login = await page.request.post('/api/users/login', { data: ADMIN })
  expect(login.ok()).toBe(true)
  await page.goto(`/admin/collections/posts/${id}`)
  await expect(panel(page)).toBeVisible({ timeout: 30_000 })
  await page.waitForLoadState('networkidle')
}

test.describe('panel dokumentu', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('záložky, chyba v skrytej záložke, prepnutie z field-focus', async ({ page, request }) => {
    const headers = await authHeaders(request)
    const post = await createDraftPost(request, headers)

    try {
      await open(page, post.id)
      const tab = (name: string) => page.getByRole('tab', { name })
      await expect(tab('Stránka')).toHaveAttribute('aria-selected', 'true')
      await expect(page.locator('#field-excerpt')).toBeVisible()

      // Verzie: polia Stránky sú skryté, ale vo formulári (DOM) ostávajú.
      await tab('Verzie').click()
      await expect(panel(page)).toHaveAttribute('data-tab', 'versions')
      await expect(page.locator('#field-excerpt')).toBeHidden()
      await expect(page.locator('#field-category')).toBeHidden()
      await expect(page.locator('.kit-panel-versions__all')).toBeVisible()

      // Klávesnica: šípka vľavo → SEO → Stránka.
      await tab('Verzie').focus()
      await page.keyboard.press('ArrowLeft')
      await expect(tab('SEO')).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(tab('Stránka')).toBeFocused()
      await expect(panel(page)).toHaveAttribute('data-tab', 'page')

      // Povinný perex prázdny, publikovanie zo záložky Verzie → panel prepne na Stránku.
      await page.locator('#field-excerpt').fill('')
      const publish = async () => {
        await tab('Verzie').click()
        await page
          .getByRole('button', { name: /Publikovať/ })
          .first()
          .click()
        // Dialóg publikovania (kontrola pred publikovaním) potvrdiť, ak sa otvorí.
        const confirm = page.getByRole('button', { name: /Publikovať teraz/ })
        await confirm
          .waitFor({ timeout: 3000 })
          .then(() => confirm.click())
          .catch(() => undefined)
        await expect(panel(page)).toHaveAttribute('data-tab', 'page')
        await expect(tab('Stránka')).toHaveAttribute('data-error', 'true')
      }
      await publish()
      // Druhý pokus s rovnakou chybou prepne znova.
      await publish()

      // Klik v náhľade / ⌘K: udalosť pred otvorením poľa prepne záložku.
      await tab('Verzie').click()
      await page.evaluate(() =>
        window.dispatchEvent(
          new CustomEvent('kit:reveal-field', { detail: { path: 'cover.alt' } }),
        ),
      )
      await expect(panel(page)).toHaveAttribute('data-tab', 'page')
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
    }
  })

  test('SEO: náhľad v Googli so šablónou webu, „Doplniť“ z publikovania otvorí titulok', async ({
    page,
    request,
  }) => {
    const headers = await authHeaders(request)
    const post = await createDraftPost(request, headers)

    try {
      await open(page, post.id)
      const serp = page.locator('.kit-serp')
      await expect(serp).toBeHidden()
      await page.getByRole('tab', { name: 'SEO' }).click()
      await expect(serp).toBeVisible()
      await expect(serp.locator('.kit-serp__url')).toHaveText(`example.com › blog › ${post.slug}`)
      // Bez vlastného titulku: názov článku v šablóne webu; popis z perexu.
      await expect(serp.locator('.kit-serp__title')).toContainText(post.title)
      await expect(serp.locator('.kit-serp__desc')).toHaveText('Perex živého náhľadu.')

      await page.locator('#field-seo__title').fill('Vlastný titulok pre vyhľadávače')
      await expect(serp.locator('.kit-serp__title')).toContainText(
        'Vlastný titulok pre vyhľadávače',
      )

      // Späť na Stránku; kontrola v dialógu publikovania „Doplniť“ → záložka SEO a fokus.
      await page.locator('#field-seo__title').fill('')
      await page.getByRole('tab', { name: 'Stránka' }).click()
      await page
        .getByRole('button', { name: /Publikovať/ })
        .first()
        .click()
      // Prvá kontrola = SEO titulok a popis (článok má perex, fotku aj text).
      await page.getByRole('dialog').getByText('Doplniť').first().click()
      await expect(panel(page)).toHaveAttribute('data-tab', 'seo')
      await expect(page.locator('#field-seo__title')).toBeFocused()
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
    }
  })
})
