import { expect, type Page, test } from '@playwright/test'

import { pressTab } from './keys'

// /prvy-trening — kto → kedy → vstupenka a .ics, bez formulára.

const trackErrors = (page: Page) => {
  const errors: string[] = []
  page.on('console', (m) => {
    const t = m.text()
    // Hlášky Reactu o nezhode hydratácie; nie značka výkonu „Hydrated“ (Firefox ju v dev vypíše).
    if (m.type() === 'error' || /hydration|hydrated but/i.test(t)) errors.push(t)
  })
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

const who = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Kto ide trénovať?' }).getByRole('button', { name })
const slots = (page: Page) => page.getByRole('group', { name: 'Kedy prídeš?' }).getByRole('button')
const card = (page: Page) => page.getByRole('region', { name: 'Výber prvého tréningu' })

/** Prvky karty, ktorých obsah je širší než ony (pretečenie textu). */
const overflowing = (page: Page) =>
  page
    .locator('.book-card *:not(.sr-only)')
    .evaluateAll((els) =>
      els
        .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1)
        .map((e) => `${e.className} «${e.textContent?.slice(0, 24)}»`),
    )

const noHorizontalScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )

test('obsah zo seedu, krok 02 čaká na výber, žiadny formulár ani chyby v konzole', async ({
  page,
}) => {
  const errors = trackErrors(page)
  await page.goto('/prvy-trening')

  await expect(page.locator('h1#h-prvy')).toHaveText('Prvý tréning je na nás.')
  await expect(page.locator('.crumb')).toHaveText('Gym Starter / Prvý tréning')
  await expect(page.locator('.book-intro .thai')).toHaveAttribute('aria-hidden', 'true')
  await expect(page.locator('.book-lede')).toHaveText(
    'Bez registrácie a bez platenia. Vyber si tréning, príď o pár minút skôr a povedz trénerovi, že si tu prvýkrát.',
  )
  await expect(page.locator('.book-alt .btn')).toHaveAttribute('href', 'tel:+421 900 000 000')

  await expect(card(page).locator('.book-q .m')).toHaveText([
    '01 — Kto ide trénovať?',
    '02 — Kedy prídeš?',
  ])
  const picks = page.locator('.pick')
  await expect(picks.locator('.pick-t')).toHaveText([
    'Ja',
    'Ženský tréning',
    'Dieťa do 9 rokov',
    'Dieťa 10 – 12 rokov',
  ])
  await expect(picks.locator('.pick-n')).toHaveText(['๑', '๒', '๓', '๔'])
  for (const n of await picks.locator('.pick-n').all()) {
    await expect(n).toHaveAttribute('aria-hidden', 'true')
  }
  for (const p of await picks.all()) await expect(p).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.book-hint')).toHaveText(
    'Najprv vyber, kto ide trénovať. Ukážeme ti najbližšie termíny.',
  )
  await expect(page.locator('.book-done')).toHaveCount(0)

  await expect(page.locator('form')).toHaveCount(0)
  await expect(page.locator('input, select, textarea')).toHaveCount(0)
  await noHorizontalScroll(page)
  expect(errors).toEqual([])
})

test.describe('pevné hodiny: štvrtok 12. 11. 2026 16:00 v Bratislave', () => {
  test.use({ timezoneId: 'America/New_York' }) // termíny sa nesmú riadiť zónou zariadenia

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-12T16:00:00+01:00'))
  })

  test('kto → kedy → hotovo: 6 termínov, vstupenka, checklist a odkazy; nič sa neodosiela', async ({
    page,
  }) => {
    const errors = trackErrors(page)
    const posts: string[] = []
    page.on('request', (r) => {
      if (r.method() !== 'GET') posts.push(`${r.method()} ${r.url()}`)
    })
    await page.goto('/prvy-trening')

    await who(page, 'Ja').click()
    await expect(who(page, 'Ja')).toHaveAttribute('aria-pressed', 'true')
    await expect(slots(page)).toHaveText([
      'Dnes12. 11.18:30Ranný Mix',
      'Zajtra13. 11.17:00Kurz pre začiatočníkov',
      'Zajtra13. 11.18:00Thailand Mix',
      'Nedeľa15. 11.9:00Ranný Mix',
      'Pondelok16. 11.17:00Kurz pre začiatočníkov',
      'Pondelok16. 11.18:00Thailand Mix',
    ])
    // dospelým nikdy Sparing/Thai Fight ani 7:00 a 15:30
    await expect(
      slots(page).filter({ hasText: /Sparing|Thai Fight|(?<!\d)7:00|15:30/ }),
    ).toHaveCount(0)

    const slot = slots(page).nth(1)
    await slot.click()
    await expect(slot).toHaveAttribute('aria-pressed', 'true')
    await expect(slot).toHaveClass(/is-on/)

    const done = page.locator('.book-done')
    await expect(done.locator('.book-q .m')).toHaveText('03 — Hotovo, stačí prísť')
    await expect(done.locator('h2')).toHaveText('Vidíme sa zajtra.')
    await expect(page.locator('.sr-only[aria-live="polite"]')).toHaveText('Vidíme sa zajtra.')
    await expect(done.locator('.dt-row .d')).toHaveText('Kurz pre začiatočníkov')
    await expect(done.locator('.dt-grid .d')).toHaveText(['Pi 13. 11.', '17:00', 'Ulica 1'])
    await expect(done.locator('.dt-stub .m')).toHaveText(['Vstup: zadarmo', 'Príď o 10 minút skôr'])
    await expect(done.locator('.check li')).toHaveText([
      '01Športové oblečenie, napríklad tričko a šortky.',
      '02Fľaša s vodou a uterák.',
      '03Pri vchode povedz, že si tu prvýkrát. Tréner ti všetko ukáže.',
    ])
    await expect(done.getByRole('link', { name: 'Pridať do kalendára' })).toHaveAttribute(
      'href',
      /^\/prvy-trening\/kalendar\.ics\?slot=\d+&date=2026-11-13$/,
    )
    await expect(done.getByRole('link', { name: 'Ako sa k nám dostanem' })).toHaveAttribute(
      'href',
      '/#mapa',
    )

    // iný termín: nadpis podľa dňa („v nedeľu“), vstupenka sa prepíše
    await slots(page).nth(3).click()
    await expect(done.locator('h2')).toHaveText('Vidíme sa v nedeľu.')
    await expect(done.locator('.dt-grid .d').first()).toHaveText('Ne 15. 11.')

    // zmena „kto“ zruší výber termínu; deti dnes o 16:30 sú pod hodinu → vypadnú
    await who(page, 'Dieťa do 9 rokov').click()
    await expect(who(page, 'Ja')).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.book-done')).toHaveCount(0)
    await expect(slots(page)).toHaveText([
      'Utorok17. 11.16:30Deti do 9 rokov',
      'Štvrtok19. 11.16:30Deti do 9 rokov',
      'Utorok24. 11.16:30Deti do 9 rokov',
      'Štvrtok26. 11.16:30Deti do 9 rokov',
    ])
    for (const s of await slots(page).all())
      await expect(s).toHaveAttribute('aria-pressed', 'false')

    await expect(page.locator('form')).toHaveCount(0)
    expect(posts).toEqual([])
    expect(errors).toEqual([])
  })

  test('klávesnica: Tab/Enter na „kto“, medzerník na termín, Tab na kalendár', async ({ page }) => {
    await page.goto('/prvy-trening')
    const first = who(page, 'Ja')
    await first.focus()
    await expect(first).toBeFocused()
    await pressTab(page)
    await expect(who(page, 'Ženský tréning')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(who(page, 'Ženský tréning')).toHaveAttribute('aria-pressed', 'true')

    // Tab cez zvyšné možnosti „kto“ na prvý termín
    await pressTab(page)
    await pressTab(page)
    await pressTab(page)
    const firstSlot = slots(page).first()
    await expect(firstSlot).toBeFocused()
    await expect(firstSlot).toHaveText('Dnes12. 11.17:30Ženský tréning')
    await page.keyboard.press('Space')
    await expect(firstSlot).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.book-done h2')).toHaveText('Vidíme sa dnes.')

    const count = await slots(page).count()
    for (let i = 0; i < count; i++) await pressTab(page)
    await expect(page.getByRole('link', { name: 'Pridať do kalendára' })).toBeFocused()
    await pressTab(page)
    await expect(page.getByRole('link', { name: 'Ako sa k nám dostanem' })).toBeFocused()
  })

  test('sobota: prvý termín je zajtra, ženy majú v okne 14 dní len 4 termíny', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-14T10:00:00+01:00'))
    await page.goto('/prvy-trening')
    await who(page, 'Ja').click()
    await expect(slots(page).first()).toHaveText('Zajtra15. 11.9:00Ranný Mix')
    await who(page, 'Ženský tréning').click()
    await expect(slots(page)).toHaveCount(4)
  })
})

test('stiahnutie .ics: súbor, hlavičky a obsah udalosti (skutočný čas)', async ({ page }) => {
  await page.goto('/prvy-trening')
  await who(page, 'Ja').click()
  await slots(page).first().click()
  const link = page.getByRole('link', { name: 'Pridať do kalendára' })
  const href = (await link.getAttribute('href'))!

  const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
  expect(download.suggestedFilename()).toBe('gym-prvy-trening.ics')
  const stream = await download.createReadStream()
  const chunks: Buffer[] = []
  for await (const c of stream) chunks.push(c as Buffer)
  const body = Buffer.concat(chunks).toString('utf8')
  expect(body.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
  expect(body.endsWith('END:VCALENDAR\r\n')).toBe(true)
  expect(body).toContain('BEGIN:VTIMEZONE\r\nTZID:Europe/Bratislava\r\n')
  expect(body).toMatch(/\r\nDTSTART;TZID=Europe\/Bratislava:\d{8}T\d{6}\r\n/)
  expect(body).toMatch(/\r\nDTSTAMP:\d{8}T\d{6}Z\r\n/)
  expect(body).toContain('SUMMARY:Prvý tréning – ')
  expect(body).toContain('LOCATION:Gym Starter\\, [Budova]\\, Ulica 1\\, Mesto')

  const res = await page.request.get(href)
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toBe('text/calendar; charset=utf-8')
  expect(res.headers()['content-disposition']).toBe('attachment; filename="gym-prvy-trening.ics"')
})

test('route .ics: neplatné parametre → 400, termín mimo rozvrhu → 404', async ({ request }) => {
  const get = (q: string) => request.get(`/prvy-trening/kalendar.ics${q}`)
  expect((await get('')).status()).toBe(400)
  expect((await get('?slot=abc&date=2026-11-16')).status()).toBe(400)
  expect((await get('?slot=1&date=16.11.2026')).status()).toBe(400)
  expect((await get('?slot=999999&date=2026-11-16')).status()).toBe(404)
  // POST nie je (nič sa neodosiela)
  expect((await request.post('/prvy-trening/kalendar.ics?slot=1&date=2026-11-16')).status()).toBe(
    405,
  )
})

test('rozloženie bez pretečenia vo vstupenke a termínoch', async ({ page }) => {
  await page.goto('/prvy-trening')
  const widths =
    page.viewportSize()!.width === 1440 ? [1440, 1181, 1180, 1024, 768, 761] : [390, 360]
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 })
    await who(page, 'Ja').click()
    await slots(page).first().click()
    await expect(page.locator('.done-ticket')).toBeVisible()
    expect(await overflowing(page), `šírka ${width}`).toEqual([])
    await noHorizontalScroll(page)
    const cols = await page
      .locator('.book')
      .evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length)
    expect(cols, `stĺpce .book pri ${width}`).toBe(width > 1180 ? 2 : 1)
  }
})

test('reduced motion: karta a vstupenka bez animácie', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto('/prvy-trening')
  await who(page, 'Ja').click()
  await slots(page).first().click()
  const names = await page
    .locator('.book-body, .done-ticket')
    .evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
  expect(names.every((n) => n === 'none')).toBe(true)
  await context.close()
})

test('audit CTA: „Prvý tréning zdarma“ a „Vybrať prvý tréning“ vedú na /prvy-trening', async ({
  page,
}) => {
  await page.goto('/blog')
  const post = await page.locator('.post a, a.post').first().getAttribute('href')
  const routes = ['/', '/treningy', '/blog', '/prvy-trening', ...(post ? [post] : [])]
  const found: string[] = []
  for (const route of routes) {
    await page.goto(route)
    const links = await page.locator('a').evaluateAll((as) =>
      as
        .map((a) => ({
          text: (a.textContent ?? '').replace(/\s+/g, ' ').trim(),
          href: a.getAttribute('href'),
        }))
        .filter((l) => /^(Prvý tréning zdarma|Vybrať prvý tréning( zdarma)?)\s*→?$/.test(l.text)),
    )
    for (const l of links) {
      found.push(`${route}: ${l.text}`)
      expect(l.href, `${route}: „${l.text}“`).toBe('/prvy-trening')
    }
  }
  // nav na každej route (mobilné menu je v DOM až po otvorení), hero HP, obe CTA na /treningy
  expect(found.length).toBeGreaterThanOrEqual(8)
})
