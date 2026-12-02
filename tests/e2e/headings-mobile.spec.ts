import { expect, test } from '@playwright/test'

// Kanit na mobile: hero min(56px, 12.8vw) ostane na 3 riadkoch ako v prototype
// a nadpis plagátu min(50px, 10.3vw) sa zmestí do rámu — aj na najužších telefónoch.

for (const width of [360, 375, 390, 414]) {
  test(`${width} px: hero na 3 riadkoch, plagát bez pretečenia`, async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile', 'šírky nastavuje test, stačí jeden projekt')
    await page.setViewportSize({ width, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)

    const res = await page.evaluate(() => {
      const lines = (el: Element) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        const tops = [...range.getClientRects()].filter((r) => r.width > 0).map((r) => r.top)
        return new Set(tops.map((t) => Math.round(t / 4))).size
      }
      const overflows = (el: HTMLElement) => {
        const box = el.getBoundingClientRect()
        const range = document.createRange()
        range.selectNodeContents(el)
        return [...range.getClientRects()].some(
          (r) => r.right > box.right + 1 || r.left < box.left - 1,
        )
      }
      const hero = document.querySelector<HTMLElement>('.hero-title')!
      const poster = document.querySelector<HTMLElement>('#plagat')!
      return {
        heroLines: lines(hero),
        heroOverflow: overflows(hero),
        posterOverflow: overflows(poster),
      }
    })

    expect(res.heroLines).toBe(3)
    expect(res.heroOverflow).toBe(false)
    expect(res.posterOverflow).toBe(false)
  })
}
