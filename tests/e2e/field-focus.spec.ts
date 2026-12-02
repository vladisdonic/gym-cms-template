import { expect, type FrameLocator, type Page, test } from '@playwright/test'

import {
  ADMIN,
  authHeaders,
  createDraftPost,
  lexicalParagraph,
  openWithPreview,
  skipWithoutAdmin,
} from './admin'

// A5 — klik v živom náhľade otvorí pole: texty s `data-field` (len draftMode) dostanú rámik so
// štítkom, klik pošle `kit:focus-field` adminu; ten otvorí záložku, zroluje a zafokusuje pole.
// Fokus poľa naopak zvýrazní text v náhľade. Testy s adminom menia DB → len desktop, bez
// E2E_ADMIN_* sa preskočia (v CI nebežia).

/** Rámiky, ktoré kreslí skript náhľadu (`FieldFocusPreview`) do vrstvy nad stránkou. */
const boxes = (frame: FrameLocator) => frame.locator('[data-kit-field-focus] > div:visible')

const activeId = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '')

test.describe('klik v náhľade otvorí pole (A5)', () => {
  test('článok: titulok, perex, text a miesto v záložke', async ({ page, request }) => {
    skipWithoutAdmin()
    const headers = await authHeaders(request)
    const post = await createDraftPost(request, headers, {
      content: lexicalParagraph('Odsek textu článku pre E2E.'),
      location: 'Mesto',
    })

    try {
      const frame = await openWithPreview(page, `/admin/collections/posts/${post.id}`)
      const title = frame.locator('h1[data-field="title"]')
      await expect(title).toHaveText(post.title, { timeout: 30_000 })
      await expect(title).toHaveAttribute('data-field-doc', `posts:${post.id}`)
      await expect(page.locator('.kit-ff-hint')).toBeVisible()

      // Hover: prerušovaný rámik so štítkom poľa.
      await title.hover()
      await expect(boxes(frame)).toHaveCount(1)
      await expect(boxes(frame).first()).toContainText('Titulok')

      await title.click()
      await expect(page.locator('#field-title')).toBeFocused()
      await expect(page.locator('.kit-ff-hint')).toBeHidden()
      // Fokus poľa v admine → plný rámik okolo textu v náhľade.
      await expect(boxes(frame).first()).toHaveCSS('border-top-style', 'solid')

      // Prázdny úvodný odstavec = perex → otvorí sa pole Perex (sidebar).
      await frame.locator('p.lead').click()
      await expect(page.locator('#field-excerpt')).toBeFocused()

      // Miesto je v záložke „O článku“: provider ju otvorí.
      await frame.locator('[data-field="location"]').click()
      await expect(page.locator('#field-location')).toBeFocused()

      // Rich text: obal `display: contents`, fokus do editora Lexical.
      await frame.locator('[data-field="content"] p').first().click()
      await expect(
        page.locator('[data-field-path="content"] [contenteditable="true"]'),
      ).toBeFocused()
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
    }
  })

  test('stránka: pole v záložke a v riadku poľa, iný dokument sa ignoruje', async ({ page }) => {
    skipWithoutAdmin()
    const frame = await openWithPreview(page, '/admin/globals/home')

    await frame.locator('.hero-title').click()
    await expect(page.locator('#field-hero__title')).toBeFocused()

    // Fakt v záložke „Príbeh klubu“ (array, riadok 2).
    await frame.locator('[data-field="story.facts.1.value"]').click()
    await expect(page.locator('#field-story__facts__1__value')).toBeFocused()

    // Klubový poriadok je iný global → v editore Úvodnej stránky nie je klikateľný.
    const rules = frame.locator('[data-field-doc="global:club-rules"][data-field="title"]')
    await expect(rules).toHaveCount(1)
    await rules.click()
    await page.waitForTimeout(300)
    // Fokus ostane v iframe náhľadu (klik), žiadne pole formulára ho nedostane.
    expect(await activeId(page)).not.toMatch(/^field-/)

    // Späť na záložku „Úvod (video)“: Payload si otvorenú záložku pamätá v preferenciách
    // používateľa a ďalšie testy (live-preview) počítajú s prvou.
    await frame.locator('.hero-title').click()
    await expect(page.locator('#field-hero__title')).toBeFocused()
  })

  test('správy z iného okna sa ignorujú', async ({ page, request }) => {
    skipWithoutAdmin()
    const headers = await authHeaders(request)
    const post = await createDraftPost(request, headers)

    try {
      const frame = await openWithPreview(page, `/admin/collections/posts/${post.id}`)
      await expect(frame.locator('h1[data-field="title"]')).toBeVisible({ timeout: 30_000 })

      // Admin: správa s rovnakým originom, ale nie z okna náhľadu.
      await page.evaluate(
        (doc) => window.postMessage({ type: 'kit:focus-field', doc, path: 'title' }, '*'),
        `posts:${post.id}`,
      )
      await page.waitForTimeout(300)
      await expect(page.locator('#field-title')).not.toBeFocused()

      // Náhľad: `init` pre iný dokument od seba samého (nie od adminu) nič nezmení.
      await frame
        .locator('html')
        .evaluate(() =>
          window.postMessage(
            { type: 'kit:field-focus-init', doc: 'global:home', labels: {} },
            window.location.origin,
          ),
        )
      await frame.locator('h1[data-field="title"]').click()
      await expect(page.locator('#field-title')).toBeFocused()
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
    }
  })

  test('mimo draft módu web nemá data-field ani skript náhľadu', async ({ browser }) => {
    skipWithoutAdmin()
    const load = async (page: Page, path: string) => {
      const bodies: Promise<string>[] = []
      page.on('response', (res) => {
        if (res.request().resourceType() === 'script') bodies.push(res.text().catch(() => ''))
      })
      const res = await page.goto(path)
      await page.waitForLoadState('networkidle')
      return {
        html: (await res?.text()) ?? '',
        js: (await Promise.all(bodies)).join('\n'),
        attrs: await page.locator('[data-field]').count(),
      }
    }

    const visitor = await browser.newContext()
    const pub = await load(await visitor.newPage(), '/')
    await visitor.close()
    expect(pub.html).not.toContain('data-field')
    expect(pub.attrs).toBe(0)
    expect(pub.js).not.toContain('kit:focus-field')

    // Kontrola testu: v draftMode atribúty aj skript sú.
    const editor = await browser.newContext()
    const login = await editor.request.post('/api/users/login', { data: ADMIN })
    expect(login.ok()).toBe(true)
    const draft = await load(await editor.newPage(), '/next/preview?page=home')
    await editor.close()
    expect(draft.attrs).toBeGreaterThan(10)
    expect(draft.js).toContain('kit:focus-field')
  })
})
