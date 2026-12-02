import { expect, type Page, test } from '@playwright/test'

import { ADMIN, authHeaders, createDraftPost, setListView, skipWithoutAdmin } from './admin'

// Zoznamy ako pracovná plocha: úpravy priamo v zozname idú cez
// endpoint kitu `POST /api/kit/patch`, ktorý pri článkoch rozhoduje podľa servera. Mení DB →
// len desktop.

const login = async (page: Page) => {
  const res = await page.request.post('/api/users/login', { data: ADMIN })
  expect(res.ok()).toBe(true)
}

/** „⋯“ vo vrstve sedí pri svojom riadku: rovnaké id v rovnakom poradí, stred v riadku. */
const expectActionsAligned = async (page: Page) => {
  await expect(async () => {
    const state = await page.evaluate(() => {
      const rows = [...document.querySelectorAll<HTMLElement>('tbody tr[data-id]')]
      const acts = [...document.querySelectorAll<HTMLElement>('.kit-row-actions')]
      return {
        rows: rows.map((r) => r.dataset.id),
        acts: acts.map((a) => a.dataset.id),
        inside: acts.every((a) => {
          const row = document.querySelector(`tr[data-id="${a.dataset.id}"]`)
          if (!row) return false
          const r = row.getBoundingClientRect()
          const b = a.getBoundingClientRect()
          const mid = b.top + b.height / 2
          return mid > r.top && mid < r.bottom
        }),
      }
    })
    expect(state.acts).toEqual(state.rows)
    expect(state.inside).toBe(true)
  }).toPass()
}

/** Chyby JS v stránke (napr. pád skrytého WhereBuilderu Payloadu) — aserty by ich nevideli. */
const pageErrors = new WeakMap<Page, Error[]>()

test.beforeEach(({ page }) => {
  const errors: Error[] = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error))
})

test.afterEach(({ page }) => {
  expect(pageErrors.get(page)?.map((e) => e.message) ?? []).toEqual([])
})

/** Zoznam je hydratovaný (bunky reagujú na klik). */
const openList = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.locator('.collection-list .table')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

test.describe('zoznamy: úprava v bunke', () => {
  test.beforeEach(() => skipWithoutAdmin())

  test('prepínač „Zobraziť na webe“ zápasníka sa uloží a pri chybe vráti', async ({ page }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const list = await page.request.get('/api/fighters?limit=1&sort=order&depth=0', { headers })
    const fighter = ((await list.json()) as { docs: Array<{ id: number; active: boolean }> })
      .docs[0]

    await openList(page, '/admin/collections/fighters?limit=100')
    const toggle = page.locator(`tr[data-id="${fighter.id}"] [role="switch"]`)
    await expect(toggle).toHaveAttribute('aria-checked', String(fighter.active))

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-checked', String(!fighter.active))
    await expect(async () => {
      const res = await page.request.get(`/api/fighters/${fighter.id}?depth=0`, { headers })
      expect(((await res.json()) as { active: boolean }).active).toBe(!fighter.active)
    }).toPass()

    // Chyba servera: hodnota sa vráti a ukáže sa toast.
    await page.route('**/api/kit/patch', (route) =>
      route.fulfill({ status: 403, json: { error: 'Nemáte oprávnenie.' } }),
    )
    await toggle.click()
    await expect(page.getByText('Nemáte oprávnenie.')).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-checked', String(!fighter.active))
    await page.unroute('**/api/kit/patch')

    // Späť pôvodný stav.
    await toggle.click()
    await expect(async () => {
      const res = await page.request.get(`/api/fighters/${fighter.id}?depth=0`, { headers })
      expect(((await res.json()) as { active: boolean }).active).toBe(fighter.active)
    }).toPass()
  })

  test('článok s rozpísaným konceptom: prepínač ide do konceptu, web sa nemení', async ({
    page,
  }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const { id, title } = await createDraftPost(page.request, headers, { featured: false })
    // Publikovať a potom rozpísať koncept s iným titulkom.
    const published = await page.request.patch(`/api/posts/${id}`, {
      headers,
      data: { _status: 'published' },
    })
    expect(published.ok(), await published.text()).toBe(true)
    const draft = await page.request.patch(`/api/posts/${id}?draft=true`, {
      headers,
      data: { title: `${title} (rozpísané)` },
    })
    expect(draft.ok(), await draft.text()).toBe(true)

    try {
      // Tabuľka (galéria je predvolená): voľba zobrazenia je v cookie.
      await setListView(page, 'table')
      await openList(page, `/admin/collections/posts?where[id][equals]=${id}`)
      const toggle = page.locator(`tr[data-id="${id}"] [role="switch"]`)
      await toggle.click()
      await expect(page.getByText('Uložené do konceptu', { exact: false })).toBeVisible()

      const live = await page.request.get(`/api/posts/${id}?depth=0`, { headers })
      const liveDoc = (await live.json()) as { title: string; featured: boolean; _status: string }
      expect(liveDoc).toMatchObject({ title, featured: false, _status: 'published' })
      const latest = await page.request.get(`/api/posts/${id}?depth=0&draft=true`, { headers })
      expect(((await latest.json()) as { featured: boolean }).featured).toBe(true)
    } finally {
      await page.request.delete(`/api/posts/${id}`, { headers })
    }
  })

  test('kategória a dátum článku: výber v bunke, dátum ako formulár (12:00 UTC)', async ({
    page,
  }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const { id } = await createDraftPost(page.request, headers, { category: 'klub' })
    try {
      await setListView(page, 'table')
      await openList(page, `/admin/collections/posts?where[id][equals]=${id}`)
      const row = page.locator(`tr[data-id="${id}"]`)

      await row.locator('.cell-category .kit-cell-edit').click()
      await page.getByRole('option', { name: 'Turnaj' }).click()
      await expect(row.locator('.cell-category')).toContainText('Turnaj')

      await row.locator('.cell-publishedAt .kit-cell-edit').click()
      const input = page.locator('.kit-popover input[type="date"]')
      await input.fill('2026-10-25')
      await input.press('Enter')
      await expect(row.locator('.cell-publishedAt')).toContainText('25. 10. 2026')

      await expect(async () => {
        const res = await page.request.get(`/api/posts/${id}?depth=0&draft=true`, { headers })
        expect(await res.json()).toMatchObject({
          category: 'turnaj',
          publishedAt: '2026-10-25T12:00:00.000Z',
        })
      }).toPass()

      // Esc zahodí rozpísaný dátum.
      await row.locator('.cell-publishedAt .kit-cell-edit').click()
      await page.locator('.kit-popover input[type="date"]').fill('2026-01-01')
      await page.keyboard.press('Escape')
      await expect(page.locator('.kit-popover')).toHaveCount(0)
      await expect(row.locator('.cell-publishedAt')).toContainText('25. 10. 2026')
    } finally {
      await page.request.delete(`/api/posts/${id}`, { headers })
    }
  })

  test('tréner termínu: hľadanie a výber v bunke Tabuľky rozvrhu', async ({ page }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const slots = await page.request.get('/api/schedule-slots?limit=1&sort=weekday,time&depth=0', {
      headers,
    })
    const slot = ((await slots.json()) as { docs: Array<{ id: number; trainer: number | null }> })
      .docs[0]
    const trainers = await page.request.get('/api/trainers?limit=1&sort=name&depth=0', { headers })
    const trainer = ((await trainers.json()) as { docs: Array<{ id: number; name: string }> })
      .docs[0]

    try {
      await page.addInitScript(() => localStorage.setItem('gg-schedule-view', 'table'))
      await openList(page, `/admin/collections/schedule-slots?where[id][equals]=${slot.id}`)
      const cell = page.locator(`tr[data-id="${slot.id}"] .cell-trainer`)
      await cell.locator('.kit-cell-edit').click()
      await page.locator('.kit-popover input[type="search"]').fill(trainer.name.slice(0, 4))
      await page.getByRole('option', { name: trainer.name }).click()
      await expect(cell).toContainText(trainer.name)
      await expect(async () => {
        const res = await page.request.get(`/api/schedule-slots/${slot.id}?depth=0`, { headers })
        expect(((await res.json()) as { trainer: number | null }).trainer).toBe(trainer.id)
      }).toPass()
    } finally {
      await page.request.patch(`/api/schedule-slots/${slot.id}`, {
        headers,
        data: { trainer: slot.trainer },
      })
    }
  })

  test('menu ⋯: zmaže správny záznam aj po zmene radenia, duplikát otvorí kópiu', async ({
    page,
  }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const a = await createDraftPost(page.request, headers, { title: 'E2E menu A' })
    const b = await createDraftPost(page.request, headers, { title: 'E2E menu B' })
    const created: number[] = []
    try {
      await setListView(page, 'table')
      const where = `where[id][in]=${a.id},${b.id}`
      await openList(page, `/admin/collections/posts?${where}&sort=title`)
      await openList(page, `/admin/collections/posts?${where}&sort=-title`)
      // Po zmene radenia je A druhý riadok; menu patrí riadku podľa data-id.
      await expect(page.locator('tbody tr').nth(1)).toHaveAttribute('data-id', String(a.id))
      await page
        .locator(`.kit-row-actions[data-id="${a.id}"] .kit-row-menu[aria-haspopup="menu"]`)
        .click()
      await page.getByRole('menuitem', { name: 'Zmazať' }).click()
      const dialog = page.locator('dialog.kit-confirm')
      await expect(dialog).toContainText('E2E menu A')
      await dialog.getByRole('button', { name: 'Zmazať' }).click()
      await expect(page.locator(`tr[data-id="${a.id}"]`)).toHaveCount(0)
      expect((await page.request.get(`/api/posts/${a.id}`, { headers })).status()).toBe(404)
      expect((await page.request.get(`/api/posts/${b.id}`, { headers })).ok()).toBe(true)

      await page
        .locator(`.kit-row-actions[data-id="${b.id}"] .kit-row-menu[aria-haspopup="menu"]`)
        .click()
      await page.getByRole('menuitem', { name: 'Duplikovať' }).click()
      await page.waitForURL(/\/admin\/collections\/posts\/\d+$/)
      const copyId = Number(new URL(page.url()).pathname.split('/').pop())
      created.push(copyId)
      expect(copyId).not.toBe(b.id)
    } finally {
      for (const id of [a.id, b.id, ...created]) {
        await page.request.delete(`/api/posts/${id}`, { headers })
      }
    }
  })

  test('menu ⋯ ostane pri svojom riadku pri radení, stĺpcoch, strane a hľadaní', async ({
    page,
  }) => {
    await login(page)
    // Stĺpce zoznamu sú v preferenciách používateľa → začať aj skončiť s predvolenými.
    const origin = new URL(test.info().project.use.baseURL ?? 'http://localhost:3000').origin
    const resetColumns = () =>
      page.request.delete('/api/payload-preferences/collection-schedule-slots', {
        headers: { Origin: origin },
      })
    await resetColumns()
    try {
      await page.addInitScript(() => localStorage.setItem('gg-schedule-view', 'table'))
      await openList(page, '/admin/collections/schedule-slots?limit=10')
      await expectActionsAligned(page)

      // Radenie klikom na hlavičku (bez načítania stránky).
      await page.locator('#heading-time button').first().click()
      await page.waitForURL(/sort=/)
      await expectActionsAligned(page)

      // Nový stĺpec v Stĺpce.
      await page.getByRole('button', { name: 'Stĺpce' }).click()
      await page.locator('.pill-selector__pill', { hasText: 'Poznámka' }).click()
      await expect(page.locator('th#heading-note')).toBeVisible()
      await expectActionsAligned(page)

      // Ďalšia strana.
      await page.locator('.paginator__page', { hasText: '2' }).click()
      await page.waitForURL(/page=2/)
      await expectActionsAligned(page)

      // Hľadanie bez výsledkov a späť.
      const search = page.locator('.search-filter__input')
      await search.fill('zzz-nič-také')
      await expect(page.locator('.kit-row-actions')).toHaveCount(0)
      await search.fill('')
      await expect(page.locator('tbody tr[data-id]').first()).toBeVisible()
      await expectActionsAligned(page)
    } finally {
      await resetColumns()
    }
  })

  test('zmazanie vyhodí záznam aj z výberu hromadných akcií', async ({ page }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const a = await createDraftPost(page.request, headers, { title: 'E2E výber A' })
    try {
      await setListView(page, 'table')
      await openList(page, `/admin/collections/posts?where[id][equals]=${a.id}`)
      await page.locator(`tr[data-id="${a.id}"] .cell-_select input`).check()
      await expect(page.locator('.list-selection')).toBeVisible()
      await page
        .locator(`.kit-row-actions[data-id="${a.id}"] .kit-row-menu[aria-haspopup="menu"]`)
        .click()
      await page.getByRole('menuitem', { name: 'Zmazať' }).click()
      await page.locator('dialog.kit-confirm').getByRole('button', { name: 'Zmazať' }).click()
      await expect(page.locator(`tr[data-id="${a.id}"]`)).toHaveCount(0)
      await expect(page.locator('.list-selection')).toHaveCount(0)
    } finally {
      await page.request.delete(`/api/posts/${a.id}`, { headers })
    }
  })

  test('peek z tabuľky: kategória cez popover, Esc v popoveri, text len Enterom', async ({
    page,
  }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const { id, title } = await createDraftPost(page.request, headers, {
      category: 'klub',
      author: 'Pôvodný autor',
    })
    try {
      await setListView(page, 'table')
      await openList(page, `/admin/collections/posts?where[id][equals]=${id}`)
      await page.locator(`.kit-row-actions[data-id="${id}"] .kit-row-peek`).click()
      const peek = page.locator('aside.kit-peek')
      await expect(peek).toContainText(title)

      // Kategória cez popover nad peekom; Esc v popoveri peek nezavrie.
      await peek.getByRole('button', { name: /Zmeniť: Kategória/ }).click()
      await page.keyboard.press('Escape')
      await expect(page.locator('.kit-popover')).toHaveCount(0)
      await expect(peek).toBeVisible()
      await peek.getByRole('button', { name: /Zmeniť: Kategória/ }).click()
      await page.getByRole('option', { name: 'Turnaj' }).click()
      await expect(page.locator(`tr[data-id="${id}"] .cell-category`)).toContainText('Turnaj')

      // Text: rozpísaný a zatvorený peek neuloží, Enter áno.
      const author = peek.getByRole('textbox', { name: 'Autor' })
      await author.fill('Rozpísané')
      await peek.getByRole('button', { name: 'Zavrieť náhľad' }).click()
      await expect(peek).toHaveCount(0)
      await page.locator(`.kit-row-actions[data-id="${id}"] .kit-row-peek`).click()
      await expect(
        page.locator('aside.kit-peek').getByRole('textbox', { name: 'Autor' }),
      ).toHaveValue('Pôvodný autor')
      const input = page.locator('aside.kit-peek').getByRole('textbox', { name: 'Autor' })
      await input.fill('Nový autor')
      await input.press('Enter')

      await expect(async () => {
        const res = await page.request.get(`/api/posts/${id}?depth=0&draft=true`, { headers })
        expect(await res.json()).toMatchObject({ category: 'turnaj', author: 'Nový autor' })
      }).toPass()
    } finally {
      await page.request.delete(`/api/posts/${id}`, { headers })
    }
  })

  test('peek galérie: karta ho otvorí, Esc zavrie a fokus sa vráti na kartu', async ({ page }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const { id, title } = await createDraftPost(page.request, headers)
    try {
      await setListView(page, 'gallery')
      await page.goto(`/admin/collections/posts?where[id][equals]=${id}`)
      const card = page.locator(`li[data-id="${id}"] .kit-gallery-card`)
      await card.click()
      const peek = page.locator('aside.kit-peek')
      await expect(peek).toContainText(title)
      await expect(card).toHaveAttribute('aria-pressed', 'true')
      await expect(peek.getByRole('button', { name: /Zmeniť: Kategória/ })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(peek).toHaveCount(0)
      await expect(card).toBeFocused()
    } finally {
      await page.request.delete(`/api/posts/${id}`, { headers })
    }
  })

  test('riadok zmizne z filtra po zmene v peeku: peek ostane, po zatvorení fokus na zoznam', async ({
    page,
  }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const { id } = await createDraftPost(page.request, headers, { category: 'klub' })
    try {
      await setListView(page, 'table')
      await openList(
        page,
        `/admin/collections/posts?where[and][0][id][equals]=${id}&where[and][1][category][equals]=klub`,
      )
      await page.locator(`.kit-row-actions[data-id="${id}"] .kit-row-peek`).click()
      const peek = page.locator('aside.kit-peek')
      await peek.getByRole('button', { name: /Zmeniť: Kategória/ }).click()
      await page.getByRole('option', { name: 'Turnaj' }).click()
      await expect(page.locator(`tr[data-id="${id}"]`)).toHaveCount(0)
      await expect(peek).toBeVisible()
      await peek.getByRole('button', { name: 'Zavrieť náhľad' }).click()
      await expect(page.locator('.kit-list')).toBeFocused()

      // Úzka obrazovka: „Náhľad“ je len v menu ⋯.
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(`/admin/collections/posts?where[id][equals]=${id}`)
      await expect(page.locator(`.kit-row-actions[data-id="${id}"] .kit-row-peek`)).toBeHidden()
      await page
        .locator(`.kit-row-actions[data-id="${id}"] .kit-row-menu[aria-haspopup="menu"]`)
        .click()
      await expect(page.getByRole('menuitem', { name: 'Náhľad' })).toBeVisible()
    } finally {
      await page.request.delete(`/api/posts/${id}`, { headers })
    }
  })

  test('+ Filter: čip cez výber poľa, prežije reload, × ho zruší; Vlastný filter', async ({
    page,
  }) => {
    await login(page)
    await openList(page, '/admin/collections/fighters?limit=100')
    const rows = page.locator('tbody tr[data-id]')
    const total = await rows.count()
    expect(total).toBeGreaterThan(0)
    // Filtre Payloadu sú v pracovnej ploche nahradené čipmi.
    await expect(page.locator('.list-controls__toggle-where')).toBeHidden()

    await page.getByRole('button', { name: 'Filter' }).click()
    await page.getByRole('option', { name: 'Zobraziť na webe' }).click()
    await page.getByRole('radio', { name: 'nie' }).click()
    const chip = page.locator('.kit-filter-chip')
    await expect(chip).toHaveText(/Zobraziť na webe\s+nie/)
    await expect(page).toHaveURL(/where/)

    await page.reload()
    await expect(page.locator('.kit-filter-chip')).toHaveText(/Zobraziť na webe\s+nie/)
    await page.getByRole('button', { name: /Odstrániť filter: Zobraziť na webe/ }).click()
    await expect(page.locator('.kit-filter-chip')).toHaveCount(0)
    await expect(rows).toHaveCount(total)

    // Číslo < 3 cez formulár.
    await page.getByRole('button', { name: 'Filter' }).click()
    await page.getByRole('option', { name: 'Číslo' }).click()
    await page.getByRole('radio', { name: '<' }).click()
    await page.getByRole('textbox', { name: 'Číslo' }).fill('3')
    await page.getByRole('button', { name: 'Použiť' }).click()
    await expect(page.locator('.kit-filter-chip')).toHaveText(/Číslo\s*<\s*3/)
    await expect(async () => {
      expect(await rows.count()).toBeLessThan(total)
    }).toPass()

    // OR z iného miesta sa nedá rozložiť → jeden čip „Vlastný filter“.
    await page.goto(
      '/admin/collections/fighters?where[or][0][number][equals]=1&where[or][1][number][equals]=2',
    )
    await expect(page.locator('.kit-filter-chip')).toHaveText(/Vlastný filter/)
    await page.getByRole('button', { name: 'Odstrániť filter: Vlastný filter' }).click()
    await expect(page.locator('.kit-filter-chip')).toHaveCount(0)
  })

  test('Rozvrh si Filtre Payloadu nechá; na 390 px čipy zalomia a Stĺpce sú klikateľné', async ({
    page,
  }) => {
    await login(page)
    await page.addInitScript(() => localStorage.setItem('gg-schedule-view', 'table'))
    await openList(page, '/admin/collections/schedule-slots')
    await expect(page.locator('.list-controls__toggle-where')).toBeVisible()

    await page.setViewportSize({ width: 390, height: 844 })
    await setListView(page, 'table')
    await page.goto(
      '/admin/collections/posts?where[and][0][category][equals]=klub&where[and][1][featured][equals]=false&where[and][2][_status][equals]=published',
    )
    await expect(page.locator('.kit-filter-chip')).toHaveCount(3)
    const box = await page.locator('.kit-filters').boundingBox()
    expect(box && box.width).toBeLessThanOrEqual(390)
    await page.locator('.list-controls__toggle-columns').click()
    await expect(page.locator('.list-controls__columns')).toBeVisible()
  })

  test('záložky pohľadov: stav, uloženie vlastného, reload, premenovanie, skrytie', async ({
    page,
  }) => {
    await login(page)
    const origin = new URL(test.info().project.use.baseURL ?? 'http://localhost:3000').origin
    const reset = () =>
      // DELETE neexistujúcej preferencie v Payloade 3.93 visí → zápis prázdnej hodnoty.
      page.request.post('/api/payload-preferences/kit-list-views-posts', {
        data: { value: { custom: [], hidden: [] } },
        headers: { Origin: origin },
      })
    await reset()
    try {
      await setListView(page, 'table')
      await openList(page, '/admin/collections/posts')
      const tab = (name: RegExp) => page.locator('.kit-view__tab', { hasText: name })
      await expect(tab(/^Všetky/)).toHaveAttribute('aria-pressed', 'true')

      await tab(/^Koncepty/).click()
      await expect(page).toHaveURL(/_status/)
      await expect(tab(/^Koncepty/)).toHaveAttribute('aria-pressed', 'true')

      // Vlastný pohľad z filtra.
      await page.goto('/admin/collections/posts?where[and][0][category][equals]=klub')
      await page.getByRole('button', { name: 'Uložiť ako pohľad' }).click()
      await page.getByRole('textbox', { name: 'Názov pohľadu' }).fill('Klubové')
      await page.getByRole('button', { name: 'Uložiť', exact: true }).click()
      await expect(tab(/^Klubové/)).toHaveAttribute('aria-pressed', 'true')

      await page.reload()
      await expect(tab(/^Klubové/)).toHaveAttribute('aria-pressed', 'true')

      await page.getByRole('button', { name: 'Možnosti pohľadu: Klubové' }).click()
      await page.getByRole('menuitem', { name: 'Premenovať' }).click()
      await page.getByRole('textbox', { name: 'Názov pohľadu' }).fill('Klub')
      await page.getByRole('button', { name: 'Uložiť', exact: true }).click()
      await expect(tab(/^Klub$/)).toBeVisible()

      // Predvolený pohľad sa dá skryť a obnoviť.
      await tab(/^Tento mesiac/).click()
      await page.getByRole('button', { name: 'Možnosti pohľadu: Tento mesiac' }).click()
      await page.getByRole('menuitem', { name: 'Skryť pohľad' }).click()
      await expect(tab(/^Tento mesiac/)).toHaveCount(0)
      await page.getByRole('button', { name: 'Obnoviť skryté (1)' }).click()
      await expect(tab(/^Tento mesiac/)).toBeVisible()

      // Skryť všetky predvolené: obnoviť sa dajú aj bez jedinej záložky.
      for (const name of ['Všetky', 'Publikované', 'Koncepty', 'Tento mesiac']) {
        await tab(new RegExp(`^${name}`)).click()
        await page.getByRole('button', { name: `Možnosti pohľadu: ${name}` }).click()
        await page.getByRole('menuitem', { name: 'Skryť pohľad' }).click()
      }
      await expect(page.locator('.kit-view__tab', { hasText: /^(Všetky|Koncepty)/ })).toHaveCount(0)
      await page.getByRole('button', { name: 'Obnoviť skryté (4)' }).click()
      await expect(tab(/^Všetky/)).toBeVisible()
      await tab(/^Klub$/).click()

      await page.getByRole('button', { name: 'Možnosti pohľadu: Klub' }).click()
      await page.getByRole('menuitem', { name: 'Zmazať pohľad' }).click()
      await expect(tab(/^Klub$/)).toHaveCount(0)
    } finally {
      await reset()
    }
  })

  test('hromadne: zmena kategórie a duplikovanie v tabuľke, výber v galérii', async ({ page }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const a = await createDraftPost(page.request, headers, {
      title: 'E2E hromadne A',
      category: 'klub',
    })
    const b = await createDraftPost(page.request, headers, {
      title: 'E2E hromadne B',
      category: 'klub',
    })
    const created: number[] = []
    try {
      await setListView(page, 'table')
      await openList(page, `/admin/collections/posts?where[id][in]=${a.id},${b.id}`)
      for (const id of [a.id, b.id]) {
        await page.locator(`tr[data-id="${id}"] .cell-_select input`).check()
      }
      const bulk = page.locator('.kit-bulk')
      await expect(bulk.getByRole('button', { name: 'Duplikovať' })).toBeVisible()
      await bulk.getByRole('button', { name: 'Zmeniť kategóriu' }).click()
      await page.getByRole('option', { name: 'Turnaj' }).click()
      await expect(page.getByText('Hotovo: 2')).toBeVisible()
      for (const id of [a.id, b.id]) {
        const res = await page.request.get(`/api/posts/${id}?depth=0&draft=true`, { headers })
        expect(((await res.json()) as { category: string }).category).toBe('turnaj')
      }

      const before = await page.request.get('/api/posts?limit=0&depth=0&draft=true', { headers })
      const total = ((await before.json()) as { totalDocs: number }).totalDocs
      // Po obnovení zoznamu Payload výber zruší (ako po vlastnej hromadnej úprave) → znova.
      await expect(bulk).toHaveCount(0)
      for (const id of [a.id, b.id]) {
        await page.locator(`tr[data-id="${id}"] .cell-_select input`).check()
      }
      await bulk.getByRole('button', { name: 'Duplikovať' }).click()
      let copies: number[] = []
      await expect(async () => {
        const after = await page.request.get(
          '/api/posts?limit=10&depth=0&draft=true&sort=-createdAt',
          { headers },
        )
        const body = (await after.json()) as { totalDocs: number; docs: Array<{ id: number }> }
        expect(body.totalDocs).toBe(total + 2)
        copies = body.docs.slice(0, 2).map((d) => d.id)
      }).toPass()
      created.push(...copies)

      // Galéria: zaškrtnutie karty sa prejaví vo výbere Payloadu.
      await setListView(page, 'gallery')
      await page.goto(`/admin/collections/posts?where[id][in]=${a.id},${b.id}`)
      await page.getByRole('checkbox', { name: 'Vybrať: E2E hromadne A' }).check()
      await expect(page.locator('.kit-bulk')).toBeVisible()
    } finally {
      for (const id of [a.id, b.id, ...created]) {
        await page.request.delete(`/api/posts/${id}`, { headers })
      }
    }
  })

  test('ručné poradie trénerov: ťahanie, šípky, endpoint odmietne čiastočné poradie', async ({
    page,
  }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    type Trainer = { id: number; order: number | null }
    const read = async () =>
      (
        (await (
          await page.request.get('/api/trainers?limit=100&depth=0&sort=order', { headers })
        ).json()) as { docs: Trainer[] }
      ).docs
    const original = await read()
    const ids = original.map((t) => t.id)
    try {
      // API: bez prihlásenia, iná kolekcia, neúplné poradie.
      const post = (data: unknown, h: Record<string, string> = headers) =>
        page.request.post('/api/kit/reorder', { data, headers: h })
      expect((await post({ collection: 'trainers', ids }, {})).status()).toBe(401)
      expect((await post({ collection: 'posts', ids: [1] })).status()).toBe(403)
      expect((await post({ collection: 'trainers', ids: ids.slice(1) })).status()).toBe(409)

      await openList(page, '/admin/collections/trainers?sort=order')
      const grip = (id: number) => page.locator(`.kit-row-actions[data-id="${id}"] .kit-row-grip`)

      // Ťahanie: prvý pod tretí.
      const from = await grip(ids[0]).boundingBox()
      const target = await page.locator(`tr[data-id="${ids[2]}"]`).boundingBox()
      if (!from || !target) throw new Error('bez polohy')
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
      await page.mouse.down()
      await page.mouse.move(from.x + 4, target.y + target.height - 4, { steps: 8 })
      await page.mouse.up()
      const dragged = [ids[1], ids[2], ids[0], ...ids.slice(3)]
      await expect(async () => {
        expect((await read()).map((t) => t.id)).toEqual(dragged)
      }).toPass()
      await expect(page.locator('tbody tr[data-id]').first()).toHaveAttribute(
        'data-id',
        String(ids[1]),
      )

      // Šípka hore na úchyte dvakrát (fokus ostane na úchyte): späť na prvé miesto.
      await grip(ids[0]).focus()
      await page.keyboard.press('ArrowUp')
      await expect(async () => {
        expect((await read()).map((t) => t.id)).toEqual([ids[1], ids[0], ids[2], ...ids.slice(3)])
      }).toPass()
      await expect(grip(ids[0])).toBeFocused()
      await expect(page.locator(`tr[data-id="${ids[0]}"]`)).toHaveClass(/row-2/)
      // Počas ukladania úchyt ďalšie šípky ignoruje (aria-busy).
      await expect(grip(ids[0])).not.toHaveAttribute('aria-busy', 'true')
      await page.keyboard.press('ArrowUp')
      await expect(async () => {
        expect((await read()).map((t) => t.id)).toEqual(ids)
      }).toPass()

      // Esc počas ťahania ho zruší: po pustení sa poradie nezmení.
      const g2 = await grip(ids[0]).boundingBox()
      const last = await page.locator(`tr[data-id="${ids.at(-1)}"]`).boundingBox()
      if (!g2 || !last) throw new Error('bez polohy')
      await page.mouse.move(g2.x + g2.width / 2, g2.y + g2.height / 2)
      await page.mouse.down()
      await page.mouse.move(g2.x + 4, last.y + last.height - 4, { steps: 6 })
      await expect(page.locator('.kit-rows__drop')).toHaveCount(1)
      await page.keyboard.press('Escape')
      await expect(page.locator('.kit-rows__drop')).toHaveCount(0)
      await page.mouse.up()
      await page.waitForTimeout(500)
      expect((await read()).map((t) => t.id)).toEqual(ids)

      // Filter → úchyt zmizne (poradie sa dá meniť len nad celým zoznamom).
      await page.goto(
        '/admin/collections/trainers?sort=order&where[or][0][and][0][role][contains]=Tréner',
      )
      await expect(page.locator('.kit-row-grip')).toHaveCount(0)
    } finally {
      for (const t of original) {
        await page.request.patch(`/api/trainers/${t.id}`, { headers, data: { order: t.order } })
      }
    }
  })

  test('poradie je atomické: zamknutý tréner → nič sa nezmení', async ({ page }) => {
    await login(page)
    const headers = await authHeaders(page.request)
    const read = async () =>
      (
        (await (
          await page.request.get('/api/trainers?limit=100&depth=0&sort=order', { headers })
        ).json()) as { docs: Array<{ id: number; order: number | null }> }
      ).docs
    const original = await read()
    const lockUser = await page.request.post('/api/users', {
      headers,
      data: {
        email: `e2e-lock-order-${Date.now()}@example.test`,
        password: `Lock-${Date.now()}-x`,
        role: 'editor',
        name: 'E2E zámok poradia',
      },
    })
    const lockUserId = ((await lockUser.json()) as { doc: { id: number } }).doc.id
    let lockId: number | undefined
    try {
      // Zamknúť tretieho (prečíslovanie po otočení zmení všetkých).
      const lock = await page.request.post('/api/payload-locked-documents', {
        headers,
        data: {
          document: { relationTo: 'trainers', value: original[2].id },
          globalSlug: null,
          user: { relationTo: 'users', value: lockUserId },
        },
      })
      lockId = ((await lock.json()) as { doc: { id: number } }).doc.id
      const res = await page.request.post('/api/kit/reorder', {
        headers,
        data: { collection: 'trainers', ids: [...original].reverse().map((t) => t.id) },
      })
      expect(res.status()).toBe(423)
      expect(await read()).toEqual(original)
    } finally {
      if (lockId) await page.request.delete(`/api/payload-locked-documents/${lockId}`, { headers })
      await page.request.delete(`/api/users/${lockUserId}`, { headers })
    }
  })

  test('filtre z URL pre ďalšie operátory sa zobrazia ako čipy bez chyby stránky', async ({
    page,
  }) => {
    await login(page)
    for (const [path, chip] of [
      ['/admin/collections/trainers?where[or][0][and][0][fighter][exists]=false', /je prázdne/],
      ['/admin/collections/trainers?where[or][0][and][0][fighter][not_equals]=1', /nie je/],
      [
        '/admin/collections/posts?where[or][0][and][0][publishedAt][less_than]=2026-09-30T22:00:00.000Z',
        /pred\s*1\. 10\. 2026/,
      ],
      [
        '/admin/collections/posts?where[or][0][and][0][publishedAt][greater_than_equal]=2026-09-30T22:00:00.000Z',
        /po\s*30\. 9\. 2026/,
      ],
    ] as const) {
      await page.goto(path)
      await expect(page.locator('.kit-filter-chip').first()).toHaveText(chip)
      await page.waitForLoadState('networkidle')
    }
  })

  test('hromadné akcie kitu sú vypnuté pri „Vybrať všetko“ naprieč stranami', async ({ page }) => {
    await login(page)
    await setListView(page, 'table')
    await openList(page, '/admin/collections/posts?limit=2')
    await page.locator('thead .cell-_select input, thead input[type="checkbox"]').first().check()
    const change = page.locator('.kit-bulk').getByRole('button', { name: 'Zmeniť kategóriu' })
    await expect(change).toBeEnabled()
    await page.getByRole('button', { name: /Vybrať všetko \(\d+\)/ }).click()
    await expect(change).toBeDisabled()
    await expect(change).toHaveAttribute('title', /tejto strane/)
    // Payload si limit uloží do preferencií → späť na predvolený.
    await page.goto('/admin/collections/posts?limit=10')
    await expect(page.locator('.collection-list .table')).toBeVisible()
  })
})
