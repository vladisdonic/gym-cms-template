import { expect, type Page, test } from '@playwright/test'

import { NAV_DESKTOP_MIN } from '../../src/lib/nav'
import { pressTab } from './keys'

// nav, mobilné menu a pätička na kostrách route.

/** Hamburger namiesto desktopového navu (≤ 1023 px, R11). */
const isBurger = (page: Page) => page.viewportSize()!.width < NAV_DESKTOP_MIN

/** Chyby v konzole a neodchytené výnimky počas testu (404 zdrojov sa počítajú tiež). */
const trackErrors = (page: Page) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

const ROUTES = [
  { path: '/', current: null, footer: 'full' },
  { path: '/treningy', current: 'Tréningy', footer: 'full' },
  { path: '/prvy-trening', current: 'cta', footer: 'minimal' },
  { path: '/blog', current: 'Blog', footer: 'full' },
  { path: '/blog/bronz-z-majstrovstiev', current: 'Blog', footer: 'full' },
] as const

for (const r of ROUTES) {
  test(`${r.path}: nav, aktívna položka a pätička`, async ({ page }) => {
    const errors = trackErrors(page)
    const res = await page.goto(r.path)
    expect(res?.status()).toBe(200)

    const nav = page.locator('header.nav')
    await expect(nav.locator(':scope > .nav-logo img.logo')).toBeVisible()

    const desktopLinks = nav.locator('.nav-links a')
    await expect(desktopLinks).toHaveCount(6)
    const cur = nav.locator('.nav-links a.is-cur')
    const cta = nav.locator('.nav-cta')
    if (r.current === 'cta') {
      await expect(cur).toHaveCount(0)
      await expect(cta).toHaveClass(/btn-solid/)
      await expect(cta).toHaveAttribute('aria-current', 'page')
    } else if (r.current) {
      await expect(cur).toHaveText(r.current)
      await expect(cur).toHaveAttribute(
        'aria-current',
        r.path === '/blog' || r.path === '/treningy' ? 'page' : 'true',
      )
      await expect(cta).not.toHaveClass(/btn-solid/)
    } else {
      await expect(cur).toHaveCount(0)
    }

    // Kotvy HP: na HP #…, z podstránok /#…
    const prefix = r.path === '/' ? '' : '/'
    await expect(desktopLinks.nth(1)).toHaveAttribute('href', `${prefix}#treneri`)
    await expect(cta).toHaveAttribute('href', '/prvy-trening')

    if (r.footer === 'full') {
      await expect(page.locator('.foot')).toBeVisible()
      const support = page.locator('.foot-bar a', { hasText: 'Ďakujeme mestu za podporu' })
      await expect(support).toHaveAttribute('href', `${prefix}#podpora`)
      // Q5: prázdne URL v site (kempy, 2 %, Facebook) sa nezobrazia.
      await expect(
        page.locator('.foot a', { hasText: /^(Kempy|2 % z daní|Facebook)$/ }),
      ).toHaveCount(0)
      await expect(page.locator('.foot a', { hasText: 'Instagram' })).toBeVisible()
    } else {
      await expect(page.locator('.foot')).toHaveCount(0)
      await expect(page.locator('.foot-bar--min')).toContainText('Ulica 1, Mesto ·')
    }
    await expect(page.getByText('Vytvorené so šablónou Gym Starter')).toBeVisible()

    // Desktop: odkazy viditeľné, hamburger nie; mobil naopak.
    if (isBurger(page)) {
      await expect(desktopLinks.first()).toBeHidden()
      await expect(nav.locator('.nav-burger').first()).toBeVisible()
    } else {
      await expect(desktopLinks.first()).toBeVisible()
      await expect(nav.locator('.nav-burger').first()).toBeHidden()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    )
    expect(errors).toEqual([])
  })
}

test('neznáma URL vráti 404 s nav a pätičkou', async ({ page }) => {
  const res = await page.goto('/tato-stranka-neexistuje')
  expect(res?.status()).toBe(404)
  await expect(page.locator('header.nav')).toBeVisible()
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.getByText('Vytvorené so šablónou Gym Starter')).toBeVisible()
})

test('hamburger pod 1024 px, desktopový nav od 1024 px', async ({ page }) => {
  test.skip(page.viewportSize()!.width <= 760, 'šírky prepína desktop projekt')
  await page.goto('/treningy')
  const nav = page.locator('header.nav')
  const burger = nav.locator(':scope > .nav-burger')
  for (const width of [1440, 1100, 1024, 1023, 900, 768, 761]) {
    await page.setViewportSize({ width, height: 900 })
    const desktop = width >= NAV_DESKTOP_MIN
    await expect(nav.locator('.nav-links'), `odkazy pri ${width}px`).toBeVisible({
      visible: desktop,
    })
    await expect(nav.locator('.nav-cta'), `CTA pri ${width}px`).toBeVisible({ visible: desktop })
    await expect(burger, `hamburger pri ${width}px`).toBeVisible({ visible: !desktop })
    // Desktopový nav sa zmestí bez zalomenia: všetko v jednom riadku výšky navu.
    if (desktop) {
      const heights = await nav
        .locator('.nav-links a, .nav-cta')
        .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))
      expect(Math.max(...heights), `výška položiek pri ${width}px`).toBeLessThanOrEqual(50)
      const logo = await nav.locator(':scope > .nav-logo img').boundingBox()
      expect(logo!.width).toBe(152)
    }
  }
})

test.describe('mobilné menu', () => {
  // Mobil 390 px; v desktop projekte tablet 768 px (hamburger do 1023 px).
  test.beforeEach(async ({ page }) => {
    if (!isBurger(page)) await page.setViewportSize({ width: 768, height: 1024 })
  })

  test('klávesnica: otvorenie, focus trap, Esc, návrat focusu, zámok scrollu', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/blog')
    const burger = page.locator('header.nav > .nav-burger')
    const dialog = page.getByRole('dialog', { name: 'Menu' })
    await expect(dialog).toBeHidden()
    await expect(burger).toHaveAttribute('aria-expanded', 'false')

    await burger.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await expect(burger).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('button', { name: 'Zavrieť menu' })).toBeFocused()
    await expect(page.locator('html')).toHaveClass(/is-scroll-locked/)
    await expect(dialog.locator('a[aria-current]')).toHaveText(/Blog/)

    // Tab cyklí len v dialógu (logo, ✕, 6 odkazov, CTA, telefón, e-mail = 11).
    const focusables = await dialog.locator('a[href], button').count()
    expect(focusables).toBe(11)
    for (let i = 0; i < focusables; i++) await pressTab(page)
    await expect(page.getByRole('button', { name: 'Zavrieť menu' })).toBeFocused()
    await pressTab(page, true)
    await pressTab(page, true)
    await expect(dialog.locator('a[href^="mailto:"]')).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(burger).toBeFocused()
    await expect(burger).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('html')).not.toHaveClass(/is-scroll-locked/)
    expect(errors).toEqual([])
  })

  test('✕ zavrie menu, odkaz naviguje a menu zatvorí', async ({ page }) => {
    await page.goto('/treningy')
    const dialog = page.getByRole('dialog', { name: 'Menu' })
    await page.getByRole('button', { name: 'Otvoriť menu' }).click()
    await page.getByRole('button', { name: 'Zavrieť menu' }).click()
    await expect(dialog).toBeHidden()

    await page.getByRole('button', { name: 'Otvoriť menu' }).click()
    await dialog.getByRole('link', { name: /Prvý tréning zdarma/ }).click()
    await expect(page).toHaveURL(/\/prvy-trening$/)
    await expect(dialog).toBeHidden()
    await expect(page.locator('html')).not.toHaveClass(/is-scroll-locked/)
  })
})
