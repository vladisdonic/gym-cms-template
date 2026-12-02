import { expect, type Page, test } from '@playwright/test'

// motion engine — Lenis + ScrollTrigger efekty develop / rise / .loop / .tick.
// Rozsahy sa porovnávajú s nezávislým výpočtom z (nie s viewRange.ts).

const PAGES = ['/', '/treningy', '/blog'] as const

/** Lenis vo Firefoxe a WebKite dobehne na zlomkovú pozíciu (±1 px); kotva je stále pod navom. */
function expectAnchorTop(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1.5)
}

const trackErrors = (page: Page) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

const hasWheel = (page: Page) => test.info().project.name !== 'mobile' && !!page

/** GSAP načítaný, (voliteľne) Lenis beží a prvý debounce refresh prebehol. */
async function motionReady(page: Page, { lenis = true } = {}) {
  await page.waitForFunction(
    (withLenis) => !!window.__ggMotion?.api && (!withLenis || !!window.__ggMotion?.lenis),
    lenis,
  )
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
}

/** Okamžitý scroll (cez Lenis, ak beží) a dve snímky, nech ScrollTrigger dobehne. */
async function scrollTo(page: Page, y: number) {
  await page.evaluate(async (top) => {
    const lenis = window.__ggMotion?.lenis
    if (lenis) lenis.scrollTo(top, { immediate: true, force: true })
    else window.scrollTo(0, top)
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  }, y)
}

/** Každý ScrollTrigger efektu vs. výpočet 6.2 z layoutu (bez transformácií). */
const rangeReport = (page: Page, fixed?: Expected[]) =>
  page.evaluate((fixedExp) => {
    const SEL = {
      develop: '[data-anim="develop"]',
      rise: '[data-anim="rise"]',
      loop: 'svg.loop',
      tick: '.tick',
    } as const
    type Id = keyof typeof SEL
    const RANGE: Record<Id, [string, number][]> = {
      develop: [
        ['entry', 0],
        ['entry', 100],
      ],
      rise: [
        ['entry', 5],
        ['entry', 85],
      ],
      loop: [
        ['entry', 70],
        ['cover', 40],
      ],
      tick: [
        ['entry', 90],
        ['cover', 45],
      ],
    }
    const V = window.innerHeight
    const layoutTop = (el: Element): number => {
      if (!(el instanceof HTMLElement)) {
        const host = el.parentElement!
        return layoutTop(host) + el.getBoundingClientRect().top - host.getBoundingClientRect().top
      }
      let top = 0
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
        top += e.offsetTop + ((e.offsetParent as HTMLElement | null)?.clientTop ?? 0)
      }
      return top
    }
    const sts = window.__ggMotion!.api.ScrollTrigger.getAll().filter((st) => st.vars.id! in SEL)
    const counts = Object.fromEntries(
      (Object.keys(SEL) as Id[]).map((id) => [
        id,
        [document.querySelectorAll(SEL[id]).length, sts.filter((s) => s.vars.id === id).length],
      ]),
    )
    const rows = sts.map((st, i) => {
      const id = st.vars.id as Id
      const el = st.trigger!
      const h = el instanceof HTMLElement ? el.offsetHeight : el.getBoundingClientRect().height
      const m = Math.min(h, V)
      const [s, e] = RANGE[id].map(([n, x]) => (x / 100) * (n === 'entry' ? m : V + h))
      const top = layoutTop(el)
      const exp = fixedExp?.[i] ?? { expStart: top - V + s, expEnd: top - V + e }
      return { id, start: st.start, end: st.end, ...exp }
    })
    const bad = rows.filter(
      (r) => Math.abs(r.start - r.expStart) > 1 || Math.abs(r.end - r.expEnd) > 1,
    )
    const expected = rows.map(({ expStart, expEnd }) => ({ expStart, expEnd }))
    return { counts, bad, total: sts.length, expected }
  }, fixed)

type Expected = { expStart: number; expEnd: number }

for (const path of PAGES) {
  test(`${path}: st.start/end všetkých efektov = výpočet 6.2 (aj po refresh v strede stránky)`, async ({
    page,
  }) => {
    const errors = trackErrors(page)
    await page.goto(path)
    await motionReady(page)

    const first = await rangeReport(page)
    expect(first.total).toBeGreaterThan(0)
    for (const [id, [dom, st]] of Object.entries(first.counts)) {
      expect(st, `${id}: počet ScrollTriggerov = počet prvkov`).toBe(dom)
    }
    expect(first.bad).toEqual([])

    // R9: refresh, keď sú kapitoly prilepené (sticky) — merať sa musí prirodzená pozícia
    // (offsetTop prilepeného prvku ju neukáže, preto očakávania z prvého merania na scrolle 0).
    const mid = await page.evaluate(() => {
      const chaps = document.querySelector<HTMLElement>('.chaps')
      return chaps ? chaps.offsetTop + chaps.offsetHeight / 2 : document.body.scrollHeight / 2
    })
    await scrollTo(page, mid)
    await page.evaluate(() => window.__ggMotion!.api.ScrollTrigger.refresh())
    expect((await rangeReport(page, first.expected)).bad).toEqual([])
    expect(errors).toEqual([])
  })
}

test('stavy efektov v polovici a na konci rozsahu; koniec = hodnoty z CSS (hover hárku)', async ({
  page,
}) => {
  await page.goto('/')
  await motionReady(page)

  const probe = (id: string, index: number, at: number) =>
    page.evaluate(
      async ({ id, index, at }) => {
        const sts = window.__ggMotion!.api.ScrollTrigger.getAll().filter((s) => s.vars.id === id)
        const st = sts[index]
        const y = st.start + (st.end - st.start) * at
        const lenis = window.__ggMotion!.lenis!
        lenis.scrollTo(y, { immediate: true, force: true })
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        const el = st.trigger as HTMLElement
        const target = id === 'loop' ? el.querySelector('path')! : el
        const cs = getComputedStyle(target)
        return {
          progress: Math.round(st.progress * 100) / 100,
          filter: cs.filter,
          opacity: Number(cs.opacity),
          translate: cs.translate,
          dash: parseFloat(cs.strokeDashoffset),
          inline: target.getAttribute('style') ?? '',
          active: el.hasAttribute('data-motion'),
          frame: !!el.closest('.frame'),
        }
      },
      { id, index, at },
    )

  // Develop prvej fotky hárku (koncový stav z CSS = brightness(.82)).
  const sheetIndex = await page.evaluate(() =>
    window
      .__ggMotion!.api.ScrollTrigger.getAll()
      .filter((s) => s.vars.id === 'develop')
      .findIndex((s) => !!(s.trigger as Element).closest('.frame')),
  )
  const half = await probe('develop', sheetIndex, 0.5)
  expect(half.progress).toBeCloseTo(0.5, 1) // scroll je na celé (zariadenie) pixely
  expect(half.active).toBe(true)
  // 3.2 → .82, .28 → 1, 5 px → 0 lineárne podľa skutočného progressu
  const [b, c, blur] = half.filter.match(/[\d.]+/g)!.map(Number)
  const p = half.progress
  expect(b).toBeCloseTo(3.2 + (0.82 - 3.2) * p, 1)
  expect(c).toBeCloseTo(0.28 + (1 - 0.28) * p, 1)
  expect(blur).toBeCloseTo(5 * (1 - p), 1)
  const end = await probe('develop', sheetIndex, 1.05)
  expect(end.filter).toBe('brightness(0.82)')
  expect(end.inline).toBe('')
  expect(end.active).toBe(false)

  const rise = await probe('rise', 0, 0.5)
  expect(rise.opacity).toBeCloseTo(0.5, 1)
  expect(parseFloat(rise.translate.split(' ')[1])).toBeCloseTo(46 * (1 - rise.opacity), 1)
  const riseEnd = await probe('rise', 0, 1.05)
  expect(riseEnd.opacity).toBe(1)
  expect(riseEnd.translate).toBe('none')
  expect(riseEnd.inline).toBe('')

  const loop = await probe('loop', 0, 0.25)
  expect(loop.dash).toBeCloseTo(0.75, 1)
  expect((await probe('loop', 0, 1.05)).dash).toBe(0)

  const tick = await probe('tick', 1, 0.5)
  expect(tick.opacity).toBeCloseTo(0.5, 1)
  expect((await probe('tick', 1, 1.05)).opacity).toBe(1)

  // Pred rozsahom: počiatočný stav ako `fill: both` v prototype.
  const before = await probe('develop', sheetIndex, -0.2)
  expect(before.filter).toBe('brightness(3.2) contrast(0.28) blur(5px)')

  if (test.info().project.name !== 'mobile') {
    await probe('develop', sheetIndex, 1.05)
    const img = page.locator('.frame img[data-anim="develop"]').first()
    await img.hover()
    await expect.poll(() => img.evaluate((el) => getComputedStyle(el).filter)).toBe('brightness(1)')
  }
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  for (const path of PAGES) {
    test(`${path}: bez Lenisu a bez tweenov, všetko v koncovom stave`, async ({ page }) => {
      const errors = trackErrors(page)
      await page.goto(path)
      await motionReady(page, { lenis: false })
      const state = await page.evaluate(() => ({
        lenis: !!window.__ggMotion?.lenis,
        htmlLenis: document.documentElement.classList.contains('lenis'),
        triggers: window.__ggMotion!.api.ScrollTrigger.getAll().length,
        active: document.querySelectorAll('[data-motion]').length,
        styled: [...document.querySelectorAll('[data-anim], .tick, .loop path')].filter((el) =>
          el.getAttribute('style')?.match(/opacity|translate|filter|stroke-dashoffset/),
        ).length,
        hidden: [...document.querySelectorAll('[data-anim], .tick')].filter(
          (el) => getComputedStyle(el).opacity !== '1',
        ).length,
        blurred: [...document.querySelectorAll('[data-anim="develop"]')].filter((el) =>
          /blur|contrast/.test(getComputedStyle(el).filter),
        ).length,
      }))
      expect(state).toEqual({
        lenis: false,
        htmlLenis: false,
        triggers: 0,
        active: 0,
        styled: 0,
        hidden: 0,
        blurred: 0,
      })
      expect(errors).toEqual([])
    })
  }

  test('kotva #rozvrh natívne pod nav (scroll-margin z CSS)', async ({ page }) => {
    await page.goto('/treningy')
    await motionReady(page, { lenis: false })
    await page.locator('a[href="#rozvrh"]').click()
    await expect
      .poll(() =>
        page.evaluate(() => document.getElementById('rozvrh')!.getBoundingClientRect().top),
      )
      .toBeCloseTo((await navH(page)) - 40, 0)
  })
})

test.describe('bez JavaScriptu', () => {
  test.use({ javaScriptEnabled: false })

  test('všetko viditeľné v koncovom stave', async ({ page }) => {
    await page.goto('/')
    const state = await page.evaluate(() => ({
      hidden: [...document.querySelectorAll('[data-anim], .tick')].filter(
        (el) => getComputedStyle(el).opacity !== '1',
      ).length,
      blurred: [...document.querySelectorAll('[data-anim="develop"]')].filter((el) =>
        /blur|contrast/.test(getComputedStyle(el).filter),
      ).length,
      undrawn: [...document.querySelectorAll<SVGPathElement>('.loop path')].filter(
        (el) => parseFloat(getComputedStyle(el).strokeDashoffset) !== 0,
      ).length,
      count: document.querySelectorAll('[data-anim]').length,
    }))
    expect(state.count).toBeGreaterThan(40)
    expect(state).toMatchObject({ hidden: 0, blurred: 0, undrawn: 0 })
  })
})

const navH = (page: Page) =>
  page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')),
  )

/** Plynulý scroll Lenisu dobehol a pozícia sa 3 snímky nemení. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(r))
    let last = -1
    let still = 0
    while (still < 3) {
      await frame()
      const smooth = window.__ggMotion?.lenis?.isScrolling === 'smooth'
      still = !smooth && window.scrollY === last ? still + 1 : 0
      last = window.scrollY
    }
  })

const topOf = (page: Page, id: string) =>
  page.evaluate((i) => document.getElementById(i)!.getBoundingClientRect().top, id)

/**
 * Kde má kotva skončiť: `margin` pod vrchom, ibaže stránka nižšie nedoscrolluje (slot `#mapa`
 * je kým  nedodá mapku na konci stránky) — vtedy pri maxime scrollu, ako natívny skok.
 */
const expectedTop = (page: Page, id: string, margin: number) =>
  page.evaluate(
    ({ i, m }) => {
      const doc = document.getElementById(i)!.getBoundingClientRect().top + window.scrollY
      const max = document.documentElement.scrollHeight - window.innerHeight
      return doc - Math.min(doc - m, max)
    },
    { i: id, m: margin },
  )

test.describe('kotvy cez Lenis pod nav', () => {
  test('#rozvrh na /treningy: eyebrow aj nadpis pod navom, URL a focus', async ({ page }) => {
    await page.goto('/treningy')
    await motionReady(page)
    const nav = await navH(page)
    await page.locator('a[href="#rozvrh"]').click()
    await page.waitForTimeout(100)
    await settled(page)
    expectAnchorTop(await topOf(page, 'rozvrh'), nav - 40) // scroll-margin-top z trainings.css
    const heading = await page.evaluate(
      () => document.querySelector('#rozvrh h2')!.getBoundingClientRect().top,
    )
    expect(heading).toBeGreaterThanOrEqual(nav)
    await expect(page).toHaveURL(/\/treningy#rozvrh$/)
    await expect(page.locator('#rozvrh')).toBeFocused()
  })

  test('#mapa na HP („Navigovať“) a priamy príchod na /#mapa', async ({ page }) => {
    await page.goto('/')
    await motionReady(page)
    await page.locator('a[href="#mapa"]').first().click()
    await page.waitForTimeout(100)
    await settled(page)
    expectAnchorTop(await topOf(page, 'mapa'), await expectedTop(page, 'mapa', 90)) // scroll-margin-top 90 px (home.css)

    await page.goto('/#mapa')
    await motionReady(page)
    await settled(page)
    expectAnchorTop(await topOf(page, 'mapa'), await expectedTop(page, 'mapa', 90))
  })

  test('/#mapa z /prvy-trening (klientska navigácia) dopadne pod nav', async ({ page }) => {
    await page.goto('/prvy-trening')
    await motionReady(page)
    await page
      .getByRole('group', { name: 'Kto ide trénovať?' })
      .getByRole('button', { name: 'Ja' })
      .click()
    await page.getByRole('group', { name: 'Kedy prídeš?' }).getByRole('button').first().click()
    await page.getByRole('link', { name: 'Ako sa k nám dostanem' }).click()
    await expect(page).toHaveURL(/\/#mapa$/)
    await page.waitForTimeout(600)
    await settled(page)
    expectAnchorTop(await topOf(page, 'mapa'), await expectedTop(page, 'mapa', 90))
  })

  test('skip link „#obsah“ presunie focus na obsah', async ({ page }) => {
    test.skip(!hasWheel(page), 'klávesnica len na desktope')
    await page.goto('/treningy')
    await motionReady(page)
    // WebKit na macOS Tabom odkazy nefokusuje (systémové nastavenie) — focus priamo.
    await page.locator('a.skip').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#obsah')).toBeFocused()
  })
})

test('mobilné menu zastaví Lenis a scroll, zatvorenie ho pustí', async ({ page }) => {
  if (hasWheel(page)) await page.setViewportSize({ width: 800, height: 900 })
  await page.goto('/')
  await motionReady(page)
  const lenisStopped = () => page.evaluate(() => window.__ggMotion!.lenis!.isStopped)

  await page.getByRole('button', { name: 'Otvoriť menu' }).click()
  await expect(page.locator('html')).toHaveClass(/is-scroll-locked/)
  await expect.poll(lenisStopped).toBe(true)
  await expect(page.locator('html')).toHaveClass(/lenis-stopped/)
  if (hasWheel(page)) {
    await page.mouse.move(400, 450)
    await page.mouse.wheel(0, 800)
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  }

  await page.keyboard.press('Escape')
  await expect.poll(lenisStopped).toBe(false)
  if (hasWheel(page)) {
    await page.mouse.wheel(0, 800)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300)
  }
})

test('prechod medzi stránkami: scroll na začiatok, efekty novej stránky', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await motionReady(page)
  await scrollTo(page, 3000)
  await page.locator('a[href="/treningy"]:visible').first().click()
  await expect(page).toHaveURL(/\/treningy$/)
  await page.waitForTimeout(600)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  const report = await rangeReport(page)
  expect(report.counts.develop[1]).toBe(report.counts.develop[0])
  expect(report.counts.loop).toEqual([0, 0]) // hárok z HP je preč
  expect(report.bad).toEqual([])
  expect(errors).toEqual([])
})

for (const path of PAGES) {
  test(`${path}: nad zlomom bez bliknutia a bez CLS`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as Window & { __cls?: number }
      w.__cls = 0
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & {
          value: number
          hadRecentInput: boolean
        })[]) {
          if (!e.hadRecentInput) w.__cls! += e.value
        }
      }).observe({ type: 'layout-shift', buffered: true })
    })
    await page.goto(path)
    await motionReady(page)
    const result = await page.evaluate(() => {
      const V = window.innerHeight
      // Prvky celé vo viewporte pri načítaní musia ostať v koncovom stave (bez inline štýlu).
      const changed = [...document.querySelectorAll('[data-anim], .tick, svg.loop')]
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return r.height > 0 && r.top >= 0 && r.bottom <= V
        })
        .filter((el) => el.hasAttribute('data-motion'))
        .map((el) => el.outerHTML.slice(0, 80))
      return { changed, cls: (window as Window & { __cls?: number }).__cls ?? 0 }
    })
    expect(result.changed).toEqual([])
    expect(result.cls).toBeLessThan(0.01)
  })
}
