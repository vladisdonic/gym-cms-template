import { expect, type Page, test } from '@playwright/test'

// Kotvy na sticky kapitoly (#treningy, #treneri): cieľ sa meria z prirodzenej polohy v toku,
// nie z prilepenej. Inak klik zo spodku stránky / z ďalšej kapitoly nechal kapitolu prekrytú.

const chapters = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.chaps > .chap')].map((c) => {
      const r = c.getBoundingClientRect()
      return { id: c.id, top: Math.round(r.top), bottom: Math.round(r.bottom) }
    }),
  )

const STARTS: [string, (page: Page) => Promise<void>][] = [
  ['z vrchu', async () => {}],
  ['z kapitoly 03', async (page) => page.mouse.wheel(0, 3700)],
  ['zo spodku stránky', async (page) => page.keyboard.press('End')],
]

// V nave je kotva len na Trénerov (Tréningy vedú na /treningy).
for (const id of ['treneri']) {
  for (const [name, prepare] of STARTS) {
    test(`#${id} ${name}: kapitola celá viditeľná, ďalšia ju neprekrýva`, async ({ page }) => {
      test.skip(test.info().project.name === 'mobile', 'na mobile kapitoly nie sú sticky')
      await page.goto('/')
      await page.waitForLoadState('networkidle')
      await page.mouse.move(700, 450)
      await prepare(page)
      await page.waitForTimeout(1500)
      await page.locator(`header a[href$="#${id}"]:visible`).first().click()
      await expect(page).toHaveURL(new RegExp(`#${id}$`))

      await expect
        .poll(async () => {
          const list = await chapters(page)
          const i = list.findIndex((c) => c.id === id)
          const target = list[i]
          const next = list[i + 1]
          return Math.abs(target.top) <= 1.5 && next.top >= target.bottom - 1.5
        })
        .toBe(true)
    })
  }
}
