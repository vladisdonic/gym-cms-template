import { expect, test } from '@playwright/test'

import { authHeaders, createDraftPost, skipWithoutAdmin } from './admin'

// Endpoint rýchlych zápisov zo zoznamu `POST /api/kit/patch`: rozhoduje podľa
// servera, rešpektuje zámok dokumentu a chyba jedného dokumentu nevráti ostatné. Mení DB
// (dokumenty si vytvorí a zmaže) → len desktop.

type Post = { title: string; featured: boolean; _status: string }

test('kit/patch: publikovaný ostane na webe, koncept sa nepublikuje, zámok 423', async ({
  request,
}) => {
  skipWithoutAdmin()
  const headers = await authHeaders(request)
  const patch = (data: unknown, h: Record<string, string> = headers) =>
    request.post('/api/kit/patch', { data, headers: h })
  const read = async (id: number, draft = false) =>
    (await (
      await request.get(`/api/posts/${id}?depth=0${draft ? '&draft=true' : ''}`, { headers })
    ).json()) as Post

  expect(
    (await patch({ collection: 'posts', ids: [1], data: { featured: true } }, {})).status(),
  ).toBe(401)
  expect((await patch({ collection: 'posts', ids: [], data: { featured: true } })).status()).toBe(
    400,
  )
  // Len kolekcie a polia, ktoré kit v zozname mení (allowlist z configu).
  expect((await patch({ collection: 'users', ids: [1], data: { role: 'admin' } })).status()).toBe(
    403,
  )
  const titleRes = await patch({ collection: 'posts', ids: [1], data: { title: 'x' } })
  expect(titleRes.status()).toBe(400)
  expect(((await titleRes.json()) as { error: string }).error).toContain('title')

  const clean = await createDraftPost(request, headers, { featured: false })
  const changed = await createDraftPost(request, headers, { featured: false })
  const lockUser = await request.post('/api/users', {
    headers,
    data: {
      email: `e2e-lock-${Date.now()}@example.test`,
      password: `Lock-${Date.now()}-x`,
      role: 'editor',
      name: 'E2E zámok',
    },
  })
  expect(lockUser.ok(), await lockUser.text()).toBe(true)
  const lockUserId = ((await lockUser.json()) as { doc: { id: number } }).doc.id
  let lockId: number | undefined

  try {
    for (const { id } of [clean, changed]) {
      const res = await request.patch(`/api/posts/${id}`, {
        headers,
        data: { _status: 'published' },
      })
      expect(res.ok(), await res.text()).toBe(true)
    }
    await request.patch(`/api/posts/${changed.id}?draft=true`, {
      headers,
      data: { title: `${changed.title} (rozpísané)` },
    })

    // Čisto publikovaný → rovno na web; s rozpísaným konceptom → do konceptu.
    const res = await patch({
      collection: 'posts',
      ids: [clean.id, changed.id],
      data: { featured: true, _status: 'draft' },
    })
    expect(await res.json()).toEqual({
      results: [
        { id: clean.id, mode: 'published' },
        { id: changed.id, mode: 'draft' },
      ],
    })
    expect(await read(clean.id)).toMatchObject({ featured: true, _status: 'published' })
    expect(await read(changed.id)).toMatchObject({
      title: changed.title,
      featured: false,
      _status: 'published',
    })
    expect(await read(changed.id, true)).toMatchObject({ featured: true, _status: 'draft' })

    // Zámok iného používateľa: 423 pre zamknutý, ostatné sa uložia.
    const lock = await request.post('/api/payload-locked-documents', {
      headers,
      data: {
        document: { relationTo: 'posts', value: clean.id },
        globalSlug: null,
        user: { relationTo: 'users', value: lockUserId },
      },
    })
    expect(lock.ok(), await lock.text()).toBe(true)
    lockId = ((await lock.json()) as { doc: { id: number } }).doc.id
    const locked = (await (
      await patch({ collection: 'posts', ids: [clean.id, changed.id], data: { featured: false } })
    ).json()) as { results: Array<Record<string, unknown>> }
    expect(locked.results[0]).toMatchObject({ id: clean.id, status: 423 })
    expect(locked.results[1]).toEqual({ id: changed.id, mode: 'draft' })
    expect((await read(clean.id)).featured).toBe(true)
  } finally {
    if (lockId) await request.delete(`/api/payload-locked-documents/${lockId}`, { headers })
    await request.delete(`/api/users/${lockUserId}`, { headers })
    for (const { id } of [clean, changed]) await request.delete(`/api/posts/${id}`, { headers })
  }
})
