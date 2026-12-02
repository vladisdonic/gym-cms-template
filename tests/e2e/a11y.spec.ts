import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test, type TestInfo } from '@playwright/test'

import { NAV_DESKTOP_MIN } from '../../src/lib/nav'

// axe na všetkých stránkach a v interaktívnych stavoch (mobilné menu, kvíz, výber termínu,
// filter blogu) na 1440 (desktop) a 390 px (mobile). Cieľ F8: 0 porušení `critical`/`serious`;
// ostatné (`moderate`/`minor`) sa len prikladajú k výsledku testu a sú zapísané v docs/performance.md.

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
const BLOCKING = new Set(['critical', 'serious'])

/**
 * Axe nad celou stránkou. Animácie sú vypnuté (reduced motion = koncový stav z CSS), inak by
 * kontrast meral prvky uprostred prechodu (develop/rise začínajú na opacity 0).
 */
async function scan(page: Page, info: TestInfo, label: string) {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  const summary = result.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }))
  await info.attach(`axe-${label}.json`, {
    body: JSON.stringify(summary, null, 2),
    contentType: 'application/json',
  })
  const blocking = summary.filter((v) => BLOCKING.has(v.impact ?? ''))
  expect(blocking, `${label}: axe critical/serious`).toEqual([])
}

const isBurger = (page: Page) => page.viewportSize()!.width < NAV_DESKTOP_MIN

test.use({ reducedMotion: 'reduce' })

const ROUTES = [
  '/',
  '/treningy',
  '/prvy-trening',
  '/blog',
  '/blog/zapasovy-vecer-od-satne-az-po-ring',
] as const

for (const path of ROUTES) {
  test(`axe ${path}`, async ({ page }, info) => {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await scan(page, info, path)
  })
}

test('axe: otvorené mobilné menu', async ({ page }, info) => {
  test.skip(!isBurger(page), 'mobilné menu len pod 1024 px (projekt mobile)')
  await page.goto('/treningy')
  await page.locator('header.nav > .nav-burger').click()
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
  await scan(page, info, 'menu')
})

test('axe: kvíz s výsledkom', async ({ page }, info) => {
  await page.goto('/')
  const quiz = page.getByRole('group', { name: 'Tri otázky. Jedna skupina.' })
  await quiz.getByRole('button', { name: 'Dospelý' }).click()
  await quiz.getByRole('button', { name: 'Úplný začiatok' }).click()
  await quiz.getByRole('button', { name: 'Kondícia' }).click()
  await expect(quiz.locator('.result')).not.toBeEmpty()
  await scan(page, info, 'kviz')
})

test('axe: prvý tréning — výber termínu a vstupenka', async ({ page }, info) => {
  await page.goto('/prvy-trening')
  await page.getByRole('group', { name: 'Kto ide trénovať?' }).getByRole('button').first().click()
  const slots = page.getByRole('group', { name: 'Kedy prídeš?' }).getByRole('button')
  await expect(slots.first()).toBeEnabled()
  await scan(page, info, 'prvy-trening-kedy')
  await slots.first().click()
  await expect(page.locator('.book-done')).toBeVisible()
  await scan(page, info, 'prvy-trening-hotovo')
})

test('axe: filter blogu', async ({ page }, info) => {
  await page.goto('/blog')
  const filter = page.getByRole('group', { name: 'Filtrovať články' })
  await filter.getByRole('button', { name: 'Zápasy', exact: true }).click()
  await expect(filter.getByRole('button', { name: 'Zápasy', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await scan(page, info, 'blog-filter')
})
