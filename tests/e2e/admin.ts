import { type APIRequestContext, expect, type Page, test } from '@playwright/test'

// Spoločné pre e2e adminu so živým náhľadom (A4 live-preview, A5 field-focus). Testy menia DB
// → len desktop; bez E2E_ADMIN_* sa preskočia (v CI nebežia).

export const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL,
  password: process.env.E2E_ADMIN_PASSWORD,
}

/** Iframe živého náhľadu (`LivePreviewWindow` → `IframeLoader` Payloadu). */
export const IFRAME = 'iframe.iframe-loader__iframe'

export const authHeaders = async (request: APIRequestContext) => {
  const res = await request.post('/api/users/login', { data: ADMIN })
  expect(res.ok(), 'prihlásenie testovacieho admina').toBe(true)
  const { token } = (await res.json()) as { token: string }
  return { Authorization: `JWT ${token}` }
}

export const skipWithoutAdmin = () => {
  test.skip(!ADMIN.email || !ADMIN.password, 'chýba E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD')
  test.skip(test.info().project.name !== 'desktop', 'len desktop (mení DB)')
  test.slow()
}

/** Prihlási stránku a otvorí dokument so zapnutým živým náhľadom. */
export const openWithPreview = async (page: Page, path: string) => {
  const login = await page.request.post('/api/users/login', { data: ADMIN })
  expect(login.ok()).toBe(true)
  await page.goto(path)
  // Náhľad zapína oko Payloadu, pri kolekcii s režimom písania (A3) tlačidlo kitu ⌘\ (oko je
  // skryté; písanie = náhľad zatvorený). Stav si Payload pamätá v preferenciách používateľa
  // (otvorený ostane aj pri ďalšom behu) → klikať len pri zatvorenom náhľade; klik pred
  // hydratáciou adminu sa stratí, preto opakovane. Zatvorený náhľad nechá iframe v DOM.
  // Pri otvorenom náhľade je namiesto tlačidla prepínač režimov s data-writing="false".
  const writing = page.locator('.kit-writing, .kit-modes')
  const toggler = page.locator('#live-preview-toggler')
  await expect(async () => {
    if (await writing.isVisible()) {
      if ((await writing.getAttribute('data-writing')) === 'true') await writing.click()
      await expect(writing).toHaveAttribute('data-writing', 'false', { timeout: 2_000 })
    } else {
      if (!(await toggler.getAttribute('class'))?.includes('--active')) await toggler.click()
      await expect(toggler).toHaveClass(/live-preview-toggler--active/, { timeout: 2_000 })
    }
  }).toPass({ timeout: 30_000 })
  await expect(page.locator(IFRAME)).toBeVisible()
  await expect(page.locator('.kit-lp__live')).toHaveText('Naživo', { timeout: 30_000 })
  return page.frameLocator(IFRAME)
}

/** Odsek Lexicalu pre `posts.content`. */
const lexicalParagraph = (text: string) => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: [
      {
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: 'ltr',
        textFormat: 0,
        children: [
          { type: 'text', text, format: 0, style: '', mode: 'normal', detail: 0, version: 1 },
        ],
      },
    ],
  },
})

export const createDraftPost = async (
  request: APIRequestContext,
  headers: Record<string, string>,
  extra: Record<string, unknown> = {},
) => {
  const media = await request.get('/api/media?limit=1&depth=0', { headers })
  const mediaId = ((await media.json()) as { docs: Array<{ id: number }> }).docs[0].id
  const stamp = Date.now()
  const slug = `e2e-live-${stamp}`
  const title = `E2E živý náhľad ${stamp}`
  const created = await request.post('/api/posts?draft=true', {
    headers,
    data: {
      title,
      slug,
      generateSlug: false,
      category: 'klub',
      publishedAt: '2026-08-01T12:00:00.000+02:00',
      excerpt: 'Perex živého náhľadu.',
      cover: { image: mediaId },
      _status: 'draft',
      ...extra,
    },
  })
  expect(created.ok(), await created.text()).toBe(true)
  const { doc } = (await created.json()) as { doc: { id: number } }
  return { id: doc.id, slug, title }
}

export { lexicalParagraph }

/** Zobrazenie zoznamu kitu (Galéria / Tabuľka) je v cookie per kolekcia (`viewCookie`). */
export const setListView = (page: Page, view: 'table' | 'gallery', slug = 'posts') =>
  page.context().addCookies([
    {
      name: `kit-list-view-${slug}`,
      value: view,
      url: test.info().project.use.baseURL ?? 'http://localhost:3000',
    },
  ])
