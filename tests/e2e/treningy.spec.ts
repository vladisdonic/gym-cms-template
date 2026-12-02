import { expect, type Page, test } from '@playwright/test'

import { pressTab } from './keys'

// /treningy — obsah z CMS, filtre rozvrhu, taby dní s dnešným dňom, klávesnica.

/** Taby dní namiesto 7 stĺpcov (≤ 1180 px, trainings.css — R11). */
const TABS_MAX = 1180
const hasTabs = (page: Page) => page.viewportSize()!.width <= TABS_MAX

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

const live = (page: Page) => page.locator('.tt-bar [aria-live="polite"]')
const filter = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Filtrovať tréningy' }).getByRole('button', { name, exact: true })
const dayTab = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Vybrať deň' }).getByRole('button', { name, exact: true })
const visibleDays = (page: Page) =>
  page
    .locator('.tt .day')
    .evaluateAll((days) =>
      days
        .filter((d) => getComputedStyle(d).display !== 'none')
        .map((d) => (d as HTMLElement).dataset.dow),
    )

test('obsah zo seedu: štatistiky, skupiny, rozvrh, bez formulára a chýb v konzole', async ({
  page,
}) => {
  const errors = trackErrors(page)
  await page.goto('/treningy')

  await expect(page.locator('h1#h-treningy')).toHaveText('Tréningy')
  await expect(page.locator('.ph-stats .d')).toHaveText(['28', '8', '7:00'])
  await expect(page.locator('.ph-stats .m')).toHaveText([
    'tréningov týždenne',
    'skupín',
    'prvý tréning dňa',
  ])

  const groups = page.locator('.grp')
  await expect(groups).toHaveCount(8)
  const vlado = groups.filter({ hasText: 'Ranný Mix' })
  await expect(vlado.locator('.grp-when .m')).toHaveText('Po – Št 7:00 · Ut · Št 18:30 · Ne 9:00')
  await expect(vlado.locator('.grp-when .slot-t')).toHaveCount(0)
  const kurz = groups.filter({ hasText: 'Kurz pre začiatočníkov' })
  await expect(kurz.locator('.grp-when .m')).toHaveText('Po · St · Pi')
  await expect(kurz.locator('.grp-when .slot-t')).toHaveText('17:00')

  await expect(live(page)).toHaveText('28 tréningov týždenne')
  await expect(page.locator('.tt .day-h')).toHaveText([
    'Pondelok6×',
    'Utorok6×',
    'Streda6×',
    'Štvrtok6×',
    'Piatok3×',
    'Sobota—',
    'Nedeľa1×',
  ])
  await expect(page.locator('.tt .day[data-dow="6"] .day-none')).toHaveText('Bez tréningu')
  await expect(page.locator('.tt .slot')).toHaveCount(28)
  await expect(page.locator('.tt .day[data-dow="1"] .slot').first()).toContainText(
    '7:00Ranný MixVšetky úrovne',
  )
  // Poznámka pod rozvrhom: margin 22 px z prototypu .
  await expect(page.locator('.tt-note')).toHaveCSS('margin-top', '22px')

  await expect(page.locator('.prices .ticket')).toHaveCount(4)
  await expect(page.locator('.faq details')).toHaveCount(4)
  await expect(page.locator('.cta-band a[href^="tel:"]')).toHaveText('+421 900 000 000')
  await expect(page.locator('form')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => document.documentElement.clientWidth),
  )
  expect(errors).toEqual([])
})

test('filtre: aria-pressed, aria-live a is-hit / is-dim', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/treningy')
  await expect(filter(page, 'Všetko')).toHaveAttribute('aria-pressed', 'true')

  await filter(page, 'Deti').click()
  await expect(filter(page, 'Deti')).toHaveAttribute('aria-pressed', 'true')
  await expect(filter(page, 'Všetko')).toHaveAttribute('aria-pressed', 'false')
  await expect(live(page)).toHaveText('4 z 28 tréningov')
  await expect(page.locator('.tt .slot.is-hit')).toHaveCount(4)
  await expect(page.locator('.tt .slot.is-dim')).toHaveCount(24)
  await expect(page.locator('.tt .slot.is-hit').first()).toContainText('Deti')

  await filter(page, 'Sparing a zápas').click()
  await expect(live(page)).toHaveText('5 z 28 tréningov')
  await filter(page, 'Ženy').click()
  await expect(live(page)).toHaveText('2 z 28 tréningov')
  await filter(page, 'Začiatočníci').click()
  await expect(live(page)).toHaveText('3 z 28 tréningov')

  await filter(page, 'Všetko').click()
  await expect(live(page)).toHaveText('28 tréningov týždenne')
  await expect(page.locator('.tt .slot.is-dim, .tt .slot.is-hit')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('klávesnica: filtre a taby dní cez Tab, Enter a medzerník', async ({ page }) => {
  await page.goto('/treningy')
  await filter(page, 'Všetko').focus()
  await pressTab(page)
  await expect(filter(page, 'Začiatočníci')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(filter(page, 'Začiatočníci')).toHaveAttribute('aria-pressed', 'true')
  await expect(live(page)).toHaveText('3 z 28 tréningov')
  await pressTab(page)
  await pressTab(page)
  await expect(filter(page, 'Ženy')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(live(page)).toHaveText('2 z 28 tréningov')

  if (!hasTabs(page)) {
    await expect(page.getByRole('group', { name: 'Vybrať deň' })).toBeHidden()
    return
  }
  // za posledným filtrom (Sparing a zápas) nasledujú taby dní
  await pressTab(page)
  await pressTab(page)
  await expect(dayTab(page, 'Po')).toBeFocused()
  await pressTab(page)
  await pressTab(page)
  await expect(dayTab(page, 'St')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dayTab(page, 'St')).toHaveAttribute('aria-pressed', 'true')
  expect(await visibleDays(page)).toEqual(['3'])
  await pressTab(page, true)
  await page.keyboard.press('Space')
  await expect(dayTab(page, 'Ut')).toHaveAttribute('aria-pressed', 'true')
  expect(await visibleDays(page)).toEqual(['2'])
})

test.describe('taby dní (mobil a tablet)', () => {
  test.beforeEach(({ page }) => {
    test.skip(!hasTabs(page), 'na desktope je celý týždeň')
  })

  test('predvolený je dnešný deň v Bratislave a dá sa prepnúť', async ({ page }) => {
    const errors = trackErrors(page)
    await page.clock.setFixedTime(new Date('2026-11-17T10:00:00+01:00')) // utorok
    await page.goto('/treningy')
    await expect(dayTab(page, 'Ut')).toHaveAttribute('aria-pressed', 'true')
    expect(await visibleDays(page)).toEqual(['2'])
    await expect(page.locator('.tt .day.is-sel .day-h')).toHaveText('Utorok6×')

    await dayTab(page, 'So').click()
    await expect(dayTab(page, 'So')).toHaveAttribute('aria-pressed', 'true')
    await expect(dayTab(page, 'Ut')).toHaveAttribute('aria-pressed', 'false')
    expect(await visibleDays(page)).toEqual(['6'])
    await expect(page.locator('.tt .day.is-sel .day-none')).toHaveText('Bez tréningu')

    // filter platí aj v jednom dni
    await dayTab(page, 'Ne').click()
    await filter(page, 'Deti').click()
    await expect(page.locator('.tt .day.is-sel .slot.is-dim')).toHaveCount(1)
    expect(errors).toEqual([])
  })

  test('deň určuje Bratislava, nie časová zóna zariadenia', async ({ browser }) => {
    const context = await browser.newContext({
      timezoneId: 'America/New_York',
      viewport: { width: 390, height: 844 },
    })
    const page = await context.newPage()
    // ne 15. 11. 23:30 UTC = po 16. 11. 00:30 v Bratislave (v New Yorku ešte nedeľa)
    await page.clock.setFixedTime(new Date('2026-11-15T23:30:00Z'))
    await page.goto('/treningy')
    await expect(dayTab(page, 'Po')).toHaveAttribute('aria-pressed', 'true')
    expect(await visibleDays(page)).toEqual(['1'])
    await context.close()
  })

  test('bez bliknutia: správny deň ukáže CSS ešte pred hydratáciou', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-19T18:00:00+01:00')) // štvrtok
    // Zablokovaný JavaScript Next.js = React nikdy nehydratuje; beží len inline skript v <head>.
    await page.route(/\/_next\/static\/.*\.js(\?|$)/, (route) => route.abort())
    await page.goto('/treningy')
    await expect(page.locator('html')).toHaveAttribute('data-dow', '4')
    await expect(page.locator('.tt')).toHaveClass(/is-auto/)
    await expect(page.locator('.tt .day.is-sel')).toHaveCount(0)
    expect(await visibleDays(page)).toEqual(['4'])
    const tab = page.locator('.tt-days .opt[data-dow="4"]')
    await expect(tab).toHaveCSS('background-color', 'rgb(236, 231, 221)')
  })
})

test.describe('tablet', () => {
  test.beforeEach(({ page }) => {
    test.skip(page.viewportSize()!.width !== 1440, 'stačí raz (desktop projekt)')
  })

  for (const width of [768, 1024, 1180, 1200]) {
    test(`${width} px: nič nepreteká z kariet, rozvrh ${width <= TABS_MAX ? 'v taboch' : '7 dní'}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto('/treningy')
      const overflowing = await page
        .locator('.grp, .ticket, .slot, .day-h, .step, .check li')
        .evaluateAll((cards) =>
          cards
            .filter((c) => (c as HTMLElement).offsetParent && c.scrollWidth > c.clientWidth + 1)
            .map((c) => c.textContent?.slice(0, 30)),
        )
      expect(overflowing).toEqual([])
      if (width <= TABS_MAX) {
        await expect(page.getByRole('group', { name: 'Vybrať deň' })).toBeVisible()
        expect(await visibleDays(page)).toHaveLength(1)
      } else {
        await expect(page.getByRole('group', { name: 'Vybrať deň' })).toBeHidden()
        expect(await visibleDays(page)).toHaveLength(7)
      }
    })
  }
})
