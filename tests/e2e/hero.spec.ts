import { expect, type Page, test } from '@playwright/test'

// hero zoom-out. Hodnoty sa porovnávajú s nezávislým výpočtom
// (nie s components/motion/hero.ts). Beží aj vo Firefoxe a WebKite (playwright.config.ts).

const isPhone = (page: Page) => page.viewportSize()!.width <= 760

const trackErrors = (page: Page) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

/** GSAP + Lenis načítané a hero timeline vytvorený. */
async function heroReady(page: Page) {
  await page.waitForFunction(
    () =>
      !!window.__ggMotion?.lenis &&
      window.__ggMotion.api.ScrollTrigger.getAll().some((s) => s.start === 0 && s.end === 950),
  )
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
}

async function scrollTo(page: Page, y: number) {
  await page.evaluate(async (top) => {
    const lenis = window.__ggMotion?.lenis
    if (lenis) lenis.scrollTo(top, { immediate: true, force: true })
    else window.scrollTo(0, top)
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  }, y)
}

const heroState = (page: Page) =>
  page.evaluate(() => {
    const hero = document.querySelector<HTMLElement>('section.hero')!
    return {
      cls: hero.className,
      pin: hero.dataset.pin ?? null,
      heroH: hero.style.getPropertyValue('--heroH'),
      height: hero.getBoundingClientRect().height,
      stage: document.querySelector('.hero-stage')!.getBoundingClientRect().height,
      triggers:
        window.__ggMotion?.api.ScrollTrigger.getAll().filter((s) => s.start === 0 && s.end === 950)
          .length ?? 0,
    }
  })

// ---------- nezávislý výpočet tabuľky 6.4 ----------

/** cubic-bezier(.2,.7,.2,1) = ease `gg` (bisekcia na x). */
function gg(t: number) {
  const [x1, y1, x2, y2] = [0.2, 0.7, 0.2, 1]
  const bez = (a: number, b: number, s: number) =>
    3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  let lo = 0
  let hi = 1
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (bez(x1, x2, mid) < t) lo = mid
    else hi = mid
  }
  return bez(y1, y2, (lo + hi) / 2)
}

const lerp = (a: number, b: number, p: number) => a + (b - a) * p
/** Progres CSS animácie s `fill: both` v rozsahu [from, to] px. */
const prog = (y: number, from: number, to: number, ease = (p: number) => p) =>
  ease(Math.min(1, Math.max(0, (y - from) / (to - from))))

function expected(y: number, phone: boolean, W: number) {
  const pClip = prog(y, 0, 520)
  const clipTo = phone ? [18, 6, 24, 6] : [13, 27, 17, 27]
  const pL = prog(y, 200, 560, gg)
  const pR = prog(y, 260, 620, gg)
  return {
    clip: clipTo.map((v) => lerp(0, v, pClip)),
    radius: lerp(0, 3, pClip),
    scale: lerp(1.14, 1, pClip),
    copyO: lerp(1, 0, prog(y, 0, 200)),
    copyY: lerp(0, -48, prog(y, 0, 200)),
    scrimO: lerp(1, 0, prog(y, 40, 360)),
    wordO: lerp(0, 1, prog(y, 100, 520)),
    wordLsEm: lerp(0.2, 0.004, prog(y, 100, 520)),
    capO: lerp(0, 1, prog(y, 420, 600)),
    l: {
      o: lerp(0, 1, prog(y, 200, 308, gg)),
      x: lerp(-0.6 * W, 0, pL),
      yPct: lerp(-30, -58, pL),
      rot: lerp(-18, -4, pL),
    },
    r: {
      o: lerp(0, 1, prog(y, 260, 368, gg)),
      x: lerp(0.6 * W, 0, pR),
      yPct: lerp(-10, -40, pR),
      rot: lerp(16, 3, pR),
    },
  }
}

/** Nameraný stav z computed štýlov (clip-path skratka inset(1–4 hodnoty), matice transformácií). */
const measure = (page: Page) =>
  page.evaluate(() => {
    const cs = (s: string) => getComputedStyle(document.querySelector(s)!)
    const matrix = (t: string) => new DOMMatrixReadOnly(t === 'none' ? undefined : t)
    const clip = cs('.hero-media').clipPath
    const [, insets = '0%', radius = '0px'] = /^inset\(([^)]*?)(?:\s+round\s+([^)]*))?\)$/.exec(
      clip,
    ) ?? [null, null, null]
    const v = insets!.split(/\s+/).map(parseFloat)
    const four = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]]
    const side = (s: string) => {
      const el = document.querySelector<HTMLElement>(s)!
      const m = matrix(cs(s).transform)
      return {
        o: +cs(s).opacity,
        x: m.e,
        y: m.f,
        h: el.offsetHeight,
        rot: (Math.atan2(m.b, m.a) * 180) / Math.PI,
      }
    }
    const word = cs('.hero-bgword')
    return {
      clipRaw: clip,
      clip: four,
      radius: parseFloat(radius!),
      scale: matrix(cs('.hero-zoom').transform).a,
      copyO: +cs('.hero-copy').opacity,
      copyY: matrix(cs('.hero-copy').transform).f,
      tagO: +cs('.hero-tag').opacity,
      scrimO: +cs('.hero-scrim').opacity,
      wordO: +word.opacity,
      wordLsEm: parseFloat(word.letterSpacing) / parseFloat(word.fontSize),
      capO: +cs('.hero-cap').opacity,
      l: side('.hero-side.l'),
      r: side('.hero-side.r'),
      W: window.innerWidth,
    }
  })

const near = (actual: number, exp: number, tol: number, what: string) =>
  expect(Math.abs(actual - exp), `${what}: ${actual} vs. ${exp}`).toBeLessThanOrEqual(tol)

// ---------- pripnutý stav ----------

test('pripnutie: --heroH = max(640, V), sekcia + 950 px, jeden timeline 0–950', async ({
  page,
}) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await heroReady(page)
  const V = page.viewportSize()!.height
  const s = await heroState(page)
  expect(s.cls).toContain('is-pinned')
  expect(s.pin).toBe('on')
  expect(s.heroH).toBe(`${Math.max(640, V)}px`)
  expect(s.height).toBe(Math.max(640, V) + 950)
  expect(s.stage).toBe(isPhone(page) ? 720 : Math.max(640, V))
  expect(s.triggers).toBe(1)

  // stage je počas 950 px pripnutá (CSS sticky) a potom odíde
  await scrollTo(page, 600)
  const top600 = await page.locator('.hero-stage').evaluate((el) => el.getBoundingClientRect().top)
  expect(top600).toBe(0)
  expect(errors).toEqual([])
})

for (const y of [0, 260, 520, 620, 950]) {
  test(`hodnoty na scrolle ${y} px podľa tabuľky 6.4`, async ({ page }) => {
    await page.goto('/')
    await heroReady(page)
    // na 0 sa najprv odscrolluje, nech sa overí aj návrat timeline späť
    if (y === 0) await scrollTo(page, 700)
    await scrollTo(page, y)
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(y)
    const m = await measure(page)
    const phone = isPhone(page)
    const e = expected(y, phone, m.W)

    m.clip.forEach((v, i) => near(v, e.clip[i], 0.05, `clip[${i}] (${m.clipRaw})`))
    near(m.radius, e.radius, 0.02, 'clip radius')
    near(m.scale, e.scale, 0.002, 'hero-zoom scale')
    near(m.copyO, e.copyO, 0.01, 'hero-copy opacity')
    near(m.tagO, e.copyO, 0.01, 'hero-tag opacity')
    near(m.copyY, e.copyY, 0.5, 'hero-copy y')
    near(m.scrimO, e.scrimO, 0.01, 'hero-scrim opacity')
    near(m.wordO, e.wordO, 0.01, 'hero-bgword opacity')
    near(m.wordLsEm, e.wordLsEm, 0.002, 'hero-bgword letter-spacing (em)')
    near(m.capO, e.capO, 0.01, 'hero-cap opacity')

    if (phone) {
      // mobil: bočné fotky skryté ako v prototype, timeline ich neanimuje
      expect(
        await page.locator('.hero-side.l').evaluate((el) => getComputedStyle(el).display),
      ).toBe('none')
      return
    }
    for (const k of ['l', 'r'] as const) {
      near(m[k].o, e[k].o, 0.01, `side ${k} opacity`)
      near(m[k].x, e[k].x, 1, `side ${k} x`)
      near(m[k].y, (e[k].yPct / 100) * m[k].h, 1, `side ${k} y`)
      near(m[k].rot, e[k].rot, 0.1, `side ${k} rotation`)
    }
  })
}

test('pred hydratáciou má hero výšku pripnutého stavu (bez posunu obsahu)', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as Window & { __heroH0?: number }
    document.addEventListener('DOMContentLoaded', () => {
      const hero = document.querySelector<HTMLElement>('section.hero')
      if (hero && !hero.dataset.pin) w.__heroH0 = hero.getBoundingClientRect().height
    })
  })
  await page.goto('/')
  await heroReady(page)
  const [before, after] = await page.evaluate(() => [
    (window as Window & { __heroH0?: number }).__heroH0 ?? null,
    document.querySelector('section.hero')!.getBoundingClientRect().height,
  ])
  // DOMContentLoaded môže prísť až po hydratácii — vtedy nie je čo porovnať
  if (before !== null) expect(before).toBe(after)
  expect(after).toBe(Math.max(640, page.viewportSize()!.height) + 950)
})

test('zmena výšky viewportu: desktop prepočíta, dotyk ignoruje ≤ 100 px', async ({ page }) => {
  await page.goto('/')
  await heroReady(page)
  const { width, height } = page.viewportSize()!
  await scrollTo(page, 300)
  const touch = await page.evaluate(() => matchMedia('(hover: none) and (pointer: coarse)').matches)
  // projekt `mobile` (Pixel 7) emuluje dotyk → overuje vetvu R10
  expect(touch).toBe(test.info().project.name === 'mobile')
  await page.setViewportSize({ width, height: height - 60 })
  await page.waitForTimeout(300)
  const small = await heroState(page)
  expect(small.heroH).toBe(`${Math.max(640, touch ? height : height - 60)}px`)
  expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(300)

  await page.setViewportSize({ width, height: height - 160 })
  await page.waitForTimeout(300)
  expect((await heroState(page)).heroH).toBe(`${Math.max(640, height - 160)}px`)
})

// ---------- statický hero ----------

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('statický hero bez pripnutia a bez timeline', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.waitForFunction(() => !!window.__ggMotion?.api)
    await expect(page.locator('section.hero')).toHaveAttribute('data-pin', 'off')
    await page.waitForTimeout(1000) // aj po kontrole po 900 ms
    const s = await heroState(page)
    const h = isPhone(page) ? 720 : 820
    expect(s).toMatchObject({ pin: 'off', heroH: '', height: h, stage: h, triggers: 0 })
    expect(s.cls).not.toContain('is-pinned')
    await scrollTo(page, 400)
    const m = await measure(page)
    expect(m.clipRaw).toBe('inset(0%)')
    expect(m.scale).toBe(1)
    expect(m.copyO).toBe(1)
    expect(m.scrimO).toBe(1)
    expect(errors).toEqual([])
  })
})

test.describe('viewport vyšší ako 1600 px', () => {
  test.use({ viewport: { width: 1440, height: 1700 } })

  test('nepripína sa (podmienka V < 1600)', async ({ page }) => {
    test.skip(test.info().project.name === 'mobile', 'desktop viewport')
    await page.goto('/')
    await page.waitForFunction(() => !!window.__ggMotion?.lenis)
    await page.waitForTimeout(1200)
    const s = await heroState(page)
    expect(s).toMatchObject({ pin: 'off', heroH: '', height: 820, stage: 820, triggers: 0 })
  })
})

test.describe('bez JavaScriptu', () => {
  test.use({ javaScriptEnabled: false })

  test('statický hero 820 / 720 px', async ({ page }) => {
    await page.goto('/')
    const h = await page
      .locator('section.hero')
      .evaluate((el) => [el.getBoundingClientRect().height, el.getAttribute('data-pin')])
    expect(h).toEqual([isPhone(page) ? 720 : 820, null])
  })
})
