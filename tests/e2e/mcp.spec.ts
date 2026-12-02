import { createHash, randomBytes } from 'node:crypto'

import { expect, test } from '@playwright/test'

import { ADMIN, authHeaders, createDraftPost, skipWithoutAdmin } from './admin'
import { call, connect, createKey, skipWithoutMcp } from './mcp'

// MCP server. Dev server musí bežať s MCP_ENABLED=true
// a MCP_ALLOW_HOSTS=localhost (upload z lokálneho servera).

test.describe('MCP server', () => {
  test.beforeEach(async ({ request }) => {
    skipWithoutAdmin()
    await skipWithoutMcp(request)
  })

  test('nástroje: obsah a vlastné nástroje, bez mazania a používateľov', async ({
    request,
    baseURL,
  }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers)
    try {
      const client = await connect(baseURL!, key.apiKey)
      const { tools } = await client.listTools()
      const names = tools.map((t) => t.name)
      expect(names).toEqual(
        expect.arrayContaining([
          'findPosts',
          'createPosts',
          'updatePosts',
          'findScheduleSlots',
          'findMedia',
          'findPricing',
          'updatePricing',
          'read_rich_text',
          'write_rich_text',
          'upload_media_from_url',
          'describe_fields',
          'patch_fields',
          'locate',
        ]),
      )
      expect(names.filter((n) => n.startsWith('delete'))).toEqual([])
      expect(names.filter((n) => /users|mcpApiKeys/i.test(n))).toEqual([])
      expect(names).not.toContain('createMedia')
      await client.close()
    } finally {
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('kľúč bez schopnosti daný nástroj nemá', async ({ request, baseURL }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers, ['pricing.update', 'uploadMediaFromUrl'])
    try {
      const client = await connect(baseURL!, key.apiKey)
      const names = (await client.listTools()).tools.map((t) => t.name)
      expect(names).toContain('findPricing')
      expect(names).not.toContain('updatePricing')
      expect(names).not.toContain('upload_media_from_url')
      await client.close()
    } finally {
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('úprava globalu sa prejaví na webe', async ({ request, baseURL, page }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers)
    const before = (await (await request.get('/api/globals/pricing?depth=0')).json()) as {
      title: string
    }
    const title = `Cenník E2E ${Date.now()}`
    try {
      const client = await connect(baseURL!, key.apiKey)
      const out = await call(client, 'updatePricing', { title })
      expect(out).toContain(title)
      await client.close()
      const after = (await (await request.get('/api/globals/pricing?depth=0')).json()) as {
        title: string
      }
      expect(after.title).toBe(title)
      // Cenník je na stránke Tréningy (src/app/(frontend)/treningy).
      await page.goto('/treningy')
      await expect(page.getByText(title).first()).toBeAttached()
    } finally {
      await request.post('/api/globals/pricing', { headers, data: { title: before.title } })
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('text článku cez Markdown a fotka z URL', async ({ request, baseURL, page }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers)
    const post = await createDraftPost(request, headers)
    let mediaId: number | undefined
    try {
      const client = await connect(baseURL!, key.apiKey)

      const wrongPath = await call(client, 'read_rich_text', {
        collection: 'posts',
        id: String(post.id),
        path: 'nope',
      })
      expect(wrongPath).toContain('content')

      // Global, pomenovaný tab, inline editor (kurzíva = zvýraznenie)
      const lead = await call(client, 'read_rich_text', { global: 'home', path: 'story.lead' })
      expect(lead).not.toContain('Chyba')
      expect(lead.length).toBeGreaterThan(20)

      const markdown =
        'Prvý odsek s **tučným** textom.\n\n## Medzititulok\n\n- bod jeden\n- bod dva'
      // Koncept bez `draft` ostáva konceptom (M4a); publikovať ho smie len draft: false
      // s výslovným publishDraft: true (PR #31: publikujú sa aj cudzie rozpracované zmeny).
      const target = { collection: 'posts', id: String(post.id), path: 'content', markdown }
      const kept = await call(client, 'write_rich_text', target)
      expect(kept).toContain('v koncepte')
      expect((await request.get(`/api/posts/${post.id}?depth=0`)).status()).toBe(404)
      const refused = await client.callTool({
        name: 'write_rich_text',
        arguments: { ...target, draft: false },
      })
      expect(refused.isError).toBe(true)
      expect(JSON.stringify(refused.content)).toContain('nepublikovaný koncept')
      const written = await call(client, 'write_rich_text', {
        ...target,
        draft: false,
        publishDraft: true,
      })
      expect(written).toContain('na webe')
      const read = await call(client, 'read_rich_text', {
        collection: 'posts',
        id: String(post.id),
        path: 'content',
      })
      expect(read).toContain('**tučným**')
      expect(read).toContain('## Medzititulok')

      // draft: false publikuje → článok je na webe.
      await page.goto(`/blog/${post.slug}`)
      await expect(page.getByRole('heading', { name: 'Medzititulok' })).toBeVisible()

      const uploaded = await call(client, 'upload_media_from_url', {
        url: new URL('/icon.png', baseURL).toString(),
        alt: 'Ikona Gym Starter (E2E)',
        archiveTone: false,
      })
      const media = JSON.parse(uploaded) as { id: number; filename: string }
      mediaId = media.id
      expect(media.filename).toMatch(/\.png$/)

      const blocked = await call(client, 'upload_media_from_url', {
        url: 'https://169.254.169.254/latest/meta-data',
        alt: 'x',
      })
      expect(blocked).toContain('Chyba')
      await client.close()
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
      if (mediaId) await request.delete(`/api/media/${mediaId}`, { headers })
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('kľúč MCP neotvára REST API (mimo MCP by obišiel zákaz mazania)', async ({ request }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers)
    try {
      const res = await request.post('/api/globals/quiz', {
        headers: { Authorization: `payload-mcp-api-keys API-Key ${key.apiKey}` },
        data: {},
      })
      expect(res.status()).toBe(403)
    } finally {
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('bez kľúča 401', async ({ request }) => {
    const res = await request.post('/api/mcp', {
      data: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
      headers: { accept: 'application/json, text/event-stream' },
    })
    expect(res.status()).toBe(401)
    expect(res.headers()['www-authenticate']).toContain(
      '/.well-known/oauth-protected-resource/api/mcp',
    )
  })
})

type Doc = Record<string, unknown> & { id: number | string; updatedAt: string }

/** ID nového bloku z odpovede patch_fields (`insert … id \`…\``). */
const insertedIds = (out: string) =>
  [...out.matchAll(/insert `[^`]+` → index \d+, id `([0-9a-f]+)`/g)].map((m) => m[1])

// M4a: describe_fields, patch_fields, locate.
test.describe('MCP M4a: patch_fields, describe_fields, locate', () => {
  test.beforeEach(async ({ request }) => {
    skipWithoutAdmin()
    await skipWithoutMcp(request)
  })

  test('stránka z blokov: koncept, presun, Markdown, publikovanie', async ({
    request,
    baseURL,
    page,
  }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers)
    const slug = `e2e-kemp-${Date.now()}`
    let pageId: number | string | undefined
    try {
      const client = await connect(baseURL!, key.apiKey)
      const described = await call(client, 'describe_fields', {
        collection: 'pages',
        path: 'layout.text',
      })
      expect(described).toContain('layout.<id>.content — richText')

      const created = await call(client, 'createPages', {
        title: 'Letný kemp E2E',
        slug,
        layout: [],
        draft: true,
      })
      expect(created).toContain('created successfully')
      const drafts = (await (
        await request.get(`/api/pages?where[slug][equals]=${slug}&draft=true&depth=0`, { headers })
      ).json()) as { docs: Array<Doc & { layout: Array<{ id: string }> }> }
      const doc = drafts.docs[0]
      pageId = doc.id
      const media = (await (
        await request.get('/api/media?limit=1&depth=0', { headers })
      ).json()) as {
        docs: Array<{ id: number }>
      }

      // Predvolené prázdne bloky preč, 3 nové bloky, hlavička presunutá na začiatok.
      const patched = await call(client, 'patch_fields', {
        collection: 'pages',
        id: String(pageId),
        ops: [
          ...doc.layout.map(() => ({ op: 'remove', path: 'layout.0' })),
          {
            op: 'insert',
            path: 'layout',
            value: {
              blockType: 'text',
              title: 'Program kempu',
              content: '## Ráno na ringu\n\nBeh a **technika**.',
            },
          },
          {
            op: 'insert',
            path: 'layout',
            value: {
              blockType: 'ctaBand',
              title: 'Prihlás sa na kemp',
              buttons: [{ label: 'Prvý tréning', href: '/prvy-trening' }],
            },
          },
          {
            op: 'insert',
            path: 'layout',
            value: {
              blockType: 'pageHeader',
              crumb: 'Letný kemp',
              title: 'Letný kemp E2E',
              lede: 'Týždeň tréningov v lete.',
              image: { image: media.docs[0].id },
            },
          },
          { op: 'move', path: 'layout.2', to: 0 },
        ],
      })
      expect(patched).toContain('v koncepte')
      const [textId, ctaId, headerId] = insertedIds(patched)
      expect(headerId).toBeTruthy()
      expect((await request.get(`/api/pages/${pageId}?depth=0`)).status()).toBe(404)

      // Ďalšie volanie adresuje blok vráteným ID; nepublikovaný koncept publikuje len
      // draft: false s publishDraft: true (so súhlasom používateľa).
      const published = await call(client, 'patch_fields', {
        collection: 'pages',
        id: String(pageId),
        draft: false,
        publishDraft: true,
        ops: [
          {
            op: 'set_markdown',
            path: `layout.${textId}.content`,
            markdown: '## Ráno na ringu\n\nBeh, švihadlo a **technika**.',
          },
        ],
      })
      expect(published).toContain('na webe')
      const live = (await (await request.get(`/api/pages/${pageId}?depth=0`)).json()) as {
        layout: Array<{ id: string; blockType: string }>
      }
      expect(live.layout.map((b) => b.id)).toEqual([headerId, textId, ctaId])

      await page.goto(`/${slug}`)
      const heading = page.getByRole('heading', { name: 'Ráno na ringu' })
      await expect(heading).toBeVisible()
      await expect(page.getByText('Beh, švihadlo a')).toBeVisible()
      const order = await page.evaluate(() => {
        const text = document.body.textContent ?? ''
        return [
          text.indexOf('Týždeň tréningov'),
          text.indexOf('Ráno na ringu'),
          text.indexOf('Prihlás sa na kemp'),
        ]
      })
      expect(order.every((n) => n >= 0)).toBe(true)
      expect([...order].sort((a, b) => a - b)).toEqual(order)
      await client.close()
    } finally {
      if (pageId) await request.delete(`/api/pages/${pageId}`, { headers })
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('cenník: jedna cena, ostatné riadky nezmenené, pred/po; súbežná úprava', async ({
    request,
    baseURL,
  }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers)
    const before = (await (await request.get('/api/globals/pricing?depth=0')).json()) as Doc & {
      tickets: Array<{ id: string; price: string }>
    }
    const target = before.tickets[1]
    try {
      const client = await connect(baseURL!, key.apiKey)
      const out = await call(client, 'patch_fields', {
        global: 'pricing',
        expectedUpdatedAt: before.updatedAt,
        ops: [{ op: 'set', path: `tickets.${target.id}.price`, value: '45 €' }],
      })
      expect(out).toContain('na webe')
      expect(out).toContain(`${JSON.stringify(target.price)} → "45 €"`)
      const after = (await (await request.get('/api/globals/pricing?depth=0')).json()) as {
        tickets: Array<{ id: string; price: string }>
      }
      expect(after.tickets).toEqual(
        before.tickets.map((t) => (t.id === target.id ? { ...t, price: '45 €' } : t)),
      )

      // Niekto medzitým uložil v admine → so starým updatedAt sa nič neuloží.
      const stale = await call(client, 'patch_fields', {
        global: 'pricing',
        expectedUpdatedAt: before.updatedAt,
        ops: [{ op: 'set', path: `tickets.${target.id}.price`, value: '50 €' }],
      })
      expect(stale).toContain('medzitým zmenil')
      const still = (await (await request.get('/api/globals/pricing?depth=0')).json()) as {
        tickets: Array<{ id: string; price: string }>
      }
      expect(still.tickets[1].price).toBe('45 €')

      const wrong = await call(client, 'patch_fields', {
        global: 'pricing',
        ops: [{ op: 'set', path: 'tickets.neexistuje.price', value: '1 €' }],
      })
      expect(wrong).toContain(`tickets.${before.tickets[0].id}`)
      await client.close()
    } finally {
      await request.post('/api/globals/pricing', { headers, data: { tickets: before.tickets } })
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('publikovaný článok s konceptom z adminu: bez draft ostane web nezmenený', async ({
    request,
    baseURL,
  }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers)
    const post = await createDraftPost(request, headers)
    try {
      const publish = await request.patch(`/api/posts/${post.id}`, {
        headers,
        data: { _status: 'published' },
      })
      expect(publish.ok(), await publish.text()).toBe(true)
      const pending = await request.patch(`/api/posts/${post.id}?draft=true`, {
        headers,
        data: { excerpt: 'Rozpísaný perex z adminu.', _status: 'draft' },
      })
      expect(pending.ok(), await pending.text()).toBe(true)

      const client = await connect(baseURL!, key.apiKey)
      const out = await call(client, 'patch_fields', {
        collection: 'posts',
        id: String(post.id),
        ops: [{ op: 'set', path: 'title', value: `${post.title} (AI)` }],
      })
      expect(out).toContain('v koncepte')
      await client.close()

      const live = (await (await request.get(`/api/posts/${post.id}?depth=0`)).json()) as {
        title: string
        excerpt: string
        _status: string
      }
      expect(live).toMatchObject({
        title: post.title,
        excerpt: 'Perex živého náhľadu.',
        _status: 'published',
      })
      const draft = (await (
        await request.get(`/api/posts/${post.id}?depth=0&draft=true`, { headers })
      ).json()) as { title: string; excerpt: string }
      expect(draft).toMatchObject({
        title: `${post.title} (AI)`,
        excerpt: 'Rozpísaný perex z adminu.',
      })

      // draft: false by publikoval aj rozpracovaný perex z adminu → bez publishDraft odmietne.
      const again = await connect(baseURL!, key.apiKey)
      const publishArgs = { collection: 'posts', id: String(post.id), ops: [], draft: false }
      const refused = await again.callTool({ name: 'patch_fields', arguments: publishArgs })
      expect(refused.isError).toBe(true)
      expect((await request.get(`/api/posts/${post.id}?depth=0`)).status()).toBe(200)
      const published = await call(again, 'patch_fields', { ...publishArgs, publishDraft: true })
      expect(published).toContain('na webe')
      await again.close()
      const res = await request.get(`/api/posts/${post.id}?depth=0`)
      expect(res.status()).toBe(200)
      expect(await res.json()).toMatchObject({
        title: `${post.title} (AI)`,
        excerpt: 'Rozpísaný perex z adminu.',
        _status: 'published',
      })
    } finally {
      await request.delete(`/api/posts/${post.id}`, { headers })
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('locate nájde text z úvodu a adresu; do 2 s', async ({ request, baseURL }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers)
    const home = (await (await request.get('/api/globals/home?depth=0')).json()) as {
      hero: { lede: string }
    }
    try {
      const client = await connect(baseURL!, key.apiKey)
      // Kus textu bez diakritiky a inou veľkosťou písmen.
      const needle = home.hero.lede
        .slice(0, 24)
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toUpperCase()
      // Prvé volanie v `next dev` kompiluje kód nástroja; meria sa druhé.
      await call(client, 'locate', { text: 'zahriatie' })
      const start = Date.now()
      const found = await call(client, 'locate', { text: needle })
      expect(Date.now() - start).toBeLessThan(2_000)
      expect(found).toContain('(global `home`) · `hero.lede`')

      const byUrl = await call(client, 'locate', { url: '/treningy' })
      expect(byUrl).toContain('global `pricing`')
      expect(byUrl).toContain('global `trainings-page`')
      await client.close()
    } finally {
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })

  test('kľúč bez schopnosti: nástroj chýba, bez úpravy globalu ho patch_fields nezmení', async ({
    request,
    baseURL,
  }) => {
    const headers = await authHeaders(request)
    const key = await createKey(request, headers, ['locate', 'pricing.update'])
    try {
      const client = await connect(baseURL!, key.apiKey)
      const names = (await client.listTools()).tools.map((t) => t.name)
      expect(names).toContain('patch_fields')
      expect(names).not.toContain('locate')
      const out = await call(client, 'patch_fields', {
        global: 'pricing',
        ops: [{ op: 'set', path: 'title', value: 'Nie' }],
      })
      expect(out).toContain('nemá oprávnenie')
      await client.close()
    } finally {
      await request.delete(`/api/payload-mcp-api-keys/${key.id}`, { headers })
    }
  })
})

test.describe('MCP OAuth (claude.ai, ChatGPT)', () => {
  test.beforeEach(async ({ request }) => {
    skipWithoutAdmin()
    await skipWithoutMcp(request)
  })

  // Port mimo zoznamu „unsafe“ Chromu (9 je blokovaný).
  const CALLBACK = 'http://localhost:39999/callback'

  test('metadata a DCR len s povoleným redirect_uri', async ({ request }) => {
    const resource = await request.get('/.well-known/oauth-protected-resource/api/mcp')
    expect(resource.ok()).toBe(true)
    const meta = (await (await request.get('/.well-known/oauth-authorization-server')).json()) as {
      authorization_endpoint: string
      code_challenge_methods_supported: string[]
    }
    expect(meta.authorization_endpoint).toMatch(/\/admin\/mcp\/authorize$/)
    expect(meta.code_challenge_methods_supported).toEqual(['S256'])

    const evil = await request.post('/api/mcp-oauth/register', {
      data: { client_name: 'Zlý', redirect_uris: ['https://evil.example/callback'] },
    })
    expect(evil.status()).toBe(400)
    const ok = await request.post('/api/mcp-oauth/register', {
      data: { client_name: 'E2E', redirect_uris: [CALLBACK] },
    })
    expect(ok.status()).toBe(201)
  })

  test('celý tok: login, Povoliť, kód → kľúč, MCP; kód len raz; Zrušiť', async ({
    page,
    request,
    baseURL,
  }) => {
    const headers = await authHeaders(request)
    const register = await request.post('/api/mcp-oauth/register', {
      data: { client_name: 'E2E klient', redirect_uris: [CALLBACK] },
    })
    const { client_id } = (await register.json()) as { client_id: string }
    const verifier = randomBytes(32).toString('base64url')
    const challenge = createHash('sha256').update(verifier).digest('base64url')
    const authorize = `/admin/mcp/authorize?${new URLSearchParams({
      response_type: 'code',
      client_id,
      redirect_uri: CALLBACK,
      state: 'stav-123',
      code_challenge: challenge,
      code_challenge_method: 'S256',
    })}`

    // Callback klienta neexistuje; stačí adresa, kam server presmeroval (303). `page.route`
    // požiadavky po presmerovaní nezachytí, `waitForRequest` áno.
    const submit = async (button: string, tab = page) => {
      const [request] = await Promise.all([
        tab.waitForRequest((r) => r.url().startsWith(CALLBACK)),
        tab.getByRole('button', { name: button }).click(),
      ])
      return new URL(request.url())
    }

    // Neprihlásený → login so spätnou adresou.
    await page.goto(authorize)
    await expect(page).toHaveURL(/\/admin\/login\?redirect=.*mcp%2Fauthorize/)

    await page.request.post('/api/users/login', { data: ADMIN })
    await page.goto(authorize)
    await expect(
      page.getByRole('heading', { name: /E2E klient chce prístup k webu/ }),
    ).toBeVisible()

    // Zrušiť → access_denied
    const denied = await submit('Zrušiť')
    expect(denied.searchParams.get('error')).toBe('access_denied')
    expect(denied.searchParams.get('state')).toBe('stav-123')
    expect(denied.searchParams.get('code')).toBeNull()

    // Povoliť → kód (nová karta: prvá ešte dobieha na chybovú stránku callbacku)
    const tab = await page.context().newPage()
    await tab.goto(authorize)
    const allowed = await submit('Povoliť', tab)
    expect(allowed.searchParams.get('state')).toBe('stav-123')
    const code = allowed.searchParams.get('code')
    expect(code).toBeTruthy()

    const exchange = (codeVerifier: string) =>
      request.post('/api/mcp-oauth/token', {
        form: {
          grant_type: 'authorization_code',
          code: code!,
          redirect_uri: CALLBACK,
          client_id,
          code_verifier: codeVerifier,
        },
      })

    expect((await exchange(randomBytes(32).toString('base64url'))).status()).toBe(400)
    const token = await exchange(verifier)
    expect(token.status(), await token.text()).toBe(200)
    const { access_token } = (await token.json()) as { access_token: string }
    expect((await exchange(verifier)).status()).toBe(400)

    let keyId: number | undefined
    try {
      const keys = (await (
        await request.get(
          '/api/payload-mcp-api-keys?where[source][equals]=oauth&sort=-createdAt&limit=1&depth=0',
          { headers },
        )
      ).json()) as { docs: Array<{ id: number; label: string }> }
      keyId = keys.docs[0]?.id
      expect(keys.docs[0]?.label).toMatch(/^E2E klient · /)

      const client = await connect(baseURL!, access_token)
      const names = (await client.listTools()).tools.map((t) => t.name)
      expect(names).toEqual(expect.arrayContaining(['updatePricing', 'write_rich_text']))
      await client.close()
    } finally {
      if (keyId) await request.delete(`/api/payload-mcp-api-keys/${keyId}`, { headers })
    }
  })

  test('schválenie z cudzieho pôvodu 403 (CSRF)', async ({ request }) => {
    const res = await request.post('/api/mcp-oauth/approve', {
      headers: { Origin: 'https://evil.example' },
      form: { decision: 'allow' },
    })
    expect(res.status()).toBe(403)
  })

  test('neplatná žiadosť sa nepresmeruje', async ({ page }) => {
    await page.request.post('/api/users/login', { data: ADMIN })
    await page.goto(
      `/admin/mcp/authorize?${new URLSearchParams({
        response_type: 'code',
        client_id: 'falosny',
        redirect_uri: 'https://evil.example/cb',
        code_challenge: 'x',
        code_challenge_method: 'S256',
      })}`,
    )
    await expect(page.getByRole('heading', { name: 'Neplatná žiadosť o prístup' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Povoliť' })).toHaveCount(0)
  })
})
