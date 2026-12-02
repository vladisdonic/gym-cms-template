import { expect, type Page, test } from '@playwright/test'

import { ADMIN, skipWithoutAdmin } from './admin'

// Klávesové skratky adminu: predvolene len ⌘/Ctrl a `?`,
// rýchle skratky G + písmeno a N po zapnutí v prehľade; paleta aj skratky rešpektujú
// ochranu neuložených zmien Payloadu. Mení preferencie a vytvára rozpísaný záznam → len desktop.

const PREFERENCE = '/api/payload-preferences/kit-shortcuts'

/** Payload pustí cookie len s Origin zo `serverURL` (CSRF). */
const origin = () => new URL(test.info().project.use.baseURL ?? 'http://localhost:3000').origin

const login = async (page: Page, quick: boolean) => {
  const res = await page.request.post('/api/users/login', { data: ADMIN })
  expect(res.ok()).toBe(true)
  const pref = await page.request.post(PREFERENCE, {
    data: { value: { quick } },
    headers: { Origin: origin() },
  })
  expect(pref.status(), await pref.text()).toBeLessThan(300)
}

/** Admin je hydratovaný (provider skratiek už počúva). */
const ready = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.locator('.kit-nav__search')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

/** Fokus mimo polí, aby písmená patrili skratkám. */
const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement)?.blur())

test.describe('klávesové skratky', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('predvolene G + písmeno nenaviguje; ⌘K v kolekcii ponúkne nový záznam navrchu', async ({
    page,
  }) => {
    await login(page, false)
    await ready(page, '/admin/collections/trainers')
    await blur(page)
    await page.keyboard.press('g')
    await page.keyboard.press('c')
    await page.waitForTimeout(500)
    await expect(page).toHaveURL(/\/admin\/collections\/trainers(\?|$)/)

    await page.keyboard.press('ControlOrMeta+k')
    const first = page.locator('.kit-cmd__item').first()
    await expect(first).toContainText('Nový tréner')
    // Rýchle skratky vypnuté → bez písmen pri položkách
    await expect(page.locator('.kit-cmd__item .kit-cmd__key', { hasText: 'G' })).toHaveCount(0)
  })

  test('? otvorí prehľad, zapnutie rýchlych skratiek, G C skočí na Články s hláškou, N nový', async ({
    page,
  }) => {
    await login(page, false)
    await ready(page, '/admin')
    await blur(page)
    await page.keyboard.press('Shift+?')
    const dialog = page.getByRole('dialog', { name: 'Klávesové skratky' })
    await expect(dialog).toBeVisible()
    const toggle = dialog.getByRole('switch')
    await expect(toggle).not.toBeChecked()
    await toggle.check()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await blur(page)
    await page.keyboard.press('g')
    await page.keyboard.press('c')
    await expect(page).toHaveURL(/\/admin\/collections\/posts(\?|$)/)
    await expect(page.getByText('Články · G C')).toBeVisible()

    await ready(page, '/admin/collections/posts')
    await blur(page)
    await page.keyboard.press('n')
    await expect(page).toHaveURL(/\/admin\/collections\/posts\/create/)
    // Články majú autosave → Payload hneď založí prázdny koncept a presmeruje na jeho ID; zmazať,
    // nech po teste neostáva v DB koncept bez titulku.
    const created = await page
      .waitForURL(/\/admin\/collections\/posts\/\d+/, { timeout: 10_000 })
      .then(() => /\/posts\/(\d+)/.exec(page.url())?.[1])
      .catch(() => undefined)
    if (created) {
      const del = await page.request.delete(`/api/posts/${created}`, {
        headers: { Origin: origin() },
      })
      expect(del.ok(), await del.text()).toBe(true)
    }

    // Nastavenie sa uložilo k používateľovi
    await expect(async () => {
      const pref = await page.request.get(PREFERENCE, { headers: { Origin: origin() } })
      expect(((await pref.json()) as { value?: { quick?: boolean } }).value?.quick).toBe(true)
    }).toPass()
  })

  test('písanie do poľa skratky nespúšťa', async ({ page }) => {
    await login(page, true)
    await ready(page, '/admin/collections/trainers/create')
    const name = page.locator('#field-name')
    await name.click()
    await name.pressSequentially('gcn')
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(/\/admin\/collections\/trainers\/create/)
    await expect(name).toHaveValue('gcn')
  })

  test('neuložené zmeny: G C aj ⌘K sa pred odchodom opýtajú', async ({ page }) => {
    await login(page, true)
    await ready(page, '/admin/collections/trainers/create')
    await page.locator('#field-name').fill('Rozpísaný tréner')
    await blur(page)

    await page.keyboard.press('g')
    await page.keyboard.press('c')
    const modal = page.locator('.payload__modal-item')
    await expect(modal).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/collections\/trainers\/create/)
    await page.keyboard.press('Escape')
    await expect(modal).toBeHidden()

    await page.keyboard.press('ControlOrMeta+k')
    await page.locator('.kit-cmd__input').fill('Články')
    await expect(page.locator('.kit-cmd__item--sel')).toContainText('Články')
    await page.keyboard.press('Enter')
    await expect(modal).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/collections\/trainers\/create/)

    // Potvrdenie odchodu → Payload dokončí navigáciu na Články
    await modal.locator('.btn--style-primary').click()
    await expect(page).toHaveURL(/\/admin\/collections\/posts(\?|$)/)
  })

  test('neuložený global: G C sa opýta pred odchodom', async ({ page }) => {
    await login(page, true)
    await ready(page, '/admin/globals/site')
    await page.locator('#field-legalName').fill('Rozpísaný názov')
    await blur(page)
    await page.keyboard.press('g')
    await page.keyboard.press('c')
    await expect(page.locator('.payload__modal-item')).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/globals\/site/)
  })

  test('? funguje aj v článku a v globale; prehľad sa otvorí aj z palety', async ({ page }) => {
    await login(page, false)
    const posts = await page.request.get('/api/posts?limit=1&depth=0', {
      headers: { Origin: origin() },
    })
    const id = ((await posts.json()) as { docs: Array<{ id: number }> }).docs[0].id
    const dialog = page.getByRole('dialog', { name: 'Klávesové skratky' })

    for (const path of [`/admin/collections/posts/${id}`, '/admin/globals/site']) {
      await ready(page, path)
      await blur(page)
      await page.keyboard.press('Shift+?')
      await expect(dialog, path).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }

    // ⌘K → „skratky“ → ↵: paleta sa zavrie, prehľad sa otvorí a dá sa ovládať
    await page.keyboard.press('ControlOrMeta+k')
    await page.locator('.kit-cmd__input').fill('skratky')
    await expect(page.locator('.kit-cmd__item--sel')).toContainText('Klávesové skratky')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await expect(page.locator('.kit-cmd__panel')).toHaveCount(0)
    const focusInside = () =>
      dialog.evaluate((d) => d.contains(document.activeElement) && document.activeElement !== d)
    expect(await focusInside()).toBe(true)
    await page.keyboard.press('Tab')
    expect(await focusInside()).toBe(true)
    await dialog.getByRole('switch').check()
    await expect(dialog.getByRole('switch')).toBeChecked()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    // Fokus sa vrátil do stránky (nie do zaniknutého poľa palety)
    expect(await page.evaluate(() => document.activeElement?.isConnected)).toBe(true)
  })
})
