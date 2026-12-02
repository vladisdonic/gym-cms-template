import { expect, test } from '@playwright/test'

import { evalLength, MOBILE_MAX, typeSamples } from '../../src/app/(frontend)/%5Fstyleguide/samples'

// Computed font-size / line-height / odsadenia vzoriek na /_styleguide oproti škále
// (docs/type-scale.md). Očakávané hodnoty sú vo vzorkách zapísané nezávisle od type.css;
// na mobile môže mať vzorka vlastnú veľkosť `valueMobile` (hero, fakty, plagát).
const TOLERANCE = 0.05

test.describe('typografická škála Kanit', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/_styleguide')
    await page.evaluate(() => document.fonts.ready)
  })

  test('font-size, line-height a odsadenia zodpovedajú škále', async ({ page, browserName }) => {
    // Firefox počíta clamp(…vw…) o desatinu px inak (158,5 vs 158,4 px pri 11vw) — .
    const tolerance = browserName === 'firefox' ? 0.15 : TOLERANCE
    const vw = page.viewportSize()!.width
    const mobile = vw <= MOBILE_MAX
    const failures: string[] = []

    for (const s of typeSamples) {
      const value = mobile && s.valueMobile ? s.valueMobile : s.value
      const expFs = evalLength(value, vw)
      const got = await page.locator(`[data-sample="${s.id}"]`).evaluate((el, pseudo) => {
        const cs = getComputedStyle(el, pseudo ?? null)
        return {
          fs: cs.fontSize,
          lh: cs.lineHeight,
          mt: cs.marginTop,
          mb: cs.marginBottom,
          zoom: getComputedStyle(el).zoom,
        }
      }, s.pseudo)

      const fs = parseFloat(got.fs)
      const lh = got.lh.endsWith('px') ? parseFloat(got.lh) : parseFloat(got.lh) * fs
      const check = (what: string, actual: number, expected: number) => {
        if (Math.abs(actual - expected) > tolerance)
          failures.push(`${s.id} ${what}: ${actual} ≠ ${expected.toFixed(3)} (${value})`)
      }
      check('font-size', fs, expFs)
      check('line-height', lh, expFs * s.lineHeight)
      if (s.margin?.top) check('margin-top', parseFloat(got.mt), evalLength(s.margin.top, vw))
      if (s.margin?.bottom)
        check('margin-bottom', parseFloat(got.mb), evalLength(s.margin.bottom, vw))
      if (got.zoom !== '1') failures.push(`${s.id} zoom: ${got.zoom}`)
    }

    expect(failures).toEqual([])
  })

  test('fonty sa načítali, Kanit má latin-ext diakritiku aj thai glyfy', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const first = (sel: string) =>
        getComputedStyle(document.querySelector(sel)!).fontFamily.split(',')[0].trim()
      const display = first('.d')
      const mono = first('.m')
      const serif = first('.gg')
      const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family)

      // Glyf je vo fonte, ak sa šírka textu líši od samotného záložného písma.
      const canvas = document.createElement('canvas').getContext('2d')!
      const differs = (family: string, text: string) => {
        canvas.font = `800 48px monospace`
        const base = canvas.measureText(text).width
        canvas.font = `800 48px ${family}, monospace`
        return canvas.measureText(text).width !== base
      }
      await document.fonts.load(`800 48px ${display}`, 'ŽŤĽČŇÔÄ')
      await document.fonts.load(`800 48px ${display}`, 'มวยไทย')
      return {
        display,
        mono,
        serif,
        loaded,
        latinExt: differs(display, 'ŽŤĽČŇÔÄ'),
        thai: differs(display, 'มวยไทย'),
      }
    })

    expect(res.display).toMatch(/Kanit/)
    expect(res.mono).toMatch(/IBM Plex Mono/)
    expect(res.serif).toMatch(/Libre Caslon Text/)
    for (const f of [res.display, res.mono, res.serif])
      expect(res.loaded.some((l) => f.includes(l.replace(/['"]/g, '')))).toBe(true)
    expect(res.latinExt).toBe(true)
    expect(res.thai).toBe(true)
  })
})
