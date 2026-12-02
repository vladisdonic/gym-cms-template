import { describe, expect, it } from 'vitest'

import { MEDIA, SLOTS, TRAININGS } from '../../scripts/seed/content'
import { matchesSeedFilename, seed, type SeedPayload } from '../../scripts/seed/run'

type Doc = { id: number } & Record<string, unknown>
type Where = Record<string, unknown>
type Args = {
  collection: string
  slug: string
  where?: Where
  limit?: number
  id?: number
  data?: object
  filePath?: string
  context?: unknown
}

const get = (doc: Doc, field: string) => doc[field]

const matches = (doc: Doc, where: Where): boolean =>
  Object.entries(where).every(([field, cond]) => {
    if (field === 'and') return (cond as Where[]).every((w) => matches(doc, w))
    if (field === 'or') return (cond as Where[]).some((w) => matches(doc, w))
    const c = cond as { equals?: unknown; like?: string }
    const value = get(doc, field)
    if ('equals' in c) return value === c.equals
    if ('like' in c) return String(value ?? '').includes(String(c.like))
    throw new Error(`fake payload: nepodporovaná podmienka ${JSON.stringify(c)}`)
  })

/** Payload Local API v pamäti — len to, čo seed používa. */
const createFakePayload = () => {
  const collections = new Map<string, Doc[]>()
  const globals = new Map<string, Record<string, unknown>>()
  let nextId = 1
  const coll = (slug: string) => {
    if (!collections.has(slug)) collections.set(slug, [])
    return collections.get(slug)!
  }
  const contexts: unknown[] = []
  /** Súbory na disku (/media) bez záznamu v DB, napr. po resete DB. */
  const diskFiles = new Set<string>()

  const api = {
    find: async ({ collection, where, limit = 10, context }: Args) => {
      contexts.push(context)
      const docs = coll(collection).filter((d) => matches(d, where ?? {}))
      return { docs: docs.slice(0, limit) }
    },
    create: async ({ collection, data, filePath, context }: Args) => {
      contexts.push(context)
      const doc: Doc = { ...(data as object), id: nextId++ }
      if (filePath) {
        const name = String(filePath).split('/').pop()!
        // ako Payload: kolízia názvu súboru → „-1“
        const taken = diskFiles.has(name) || coll(collection).some((d) => d.filename === name)
        doc.filename = taken ? name.replace(/(\.\w+)$/, '-1$1') : name
      }
      coll(collection).push(doc)
      return doc
    },
    update: async ({ collection, id, data, context }: Args) => {
      contexts.push(context)
      const doc = coll(collection).find((d) => d.id === id)
      if (!doc) throw new Error('not found')
      Object.assign(doc, data)
      return doc
    },
    findGlobal: async ({ slug }: Args) => globals.get(slug) ?? {},
    updateGlobal: async ({ slug, data, context }: Args) => {
      contexts.push(context)
      const doc = { ...(data as object), updatedAt: new Date().toISOString() }
      globals.set(slug, doc)
      return doc
    },
  }

  return {
    payload: api as unknown as SeedPayload,
    collections,
    globals,
    contexts,
    diskFiles,
    size: (slug: string) => coll(slug).length,
  }
}

const options = { assetsDir: '/assets' }

describe('seed', () => {
  it('na prázdnej DB vytvorí kompletný obsah', async () => {
    const fake = createFakePayload()
    const report = await seed(fake.payload, options)

    expect(fake.size('media')).toBe(34)
    expect(MEDIA).toHaveLength(34)
    expect(fake.size('trainings')).toBe(8)
    expect(fake.size('schedule-slots')).toBe(28)
    expect(fake.size('trainers')).toBe(4)
    expect(fake.size('fighters')).toBe(6)
    expect(fake.size('timeline-entries')).toBe(9)
    expect(fake.size('posts')).toBe(7)
    expect(fake.size('pages')).toBe(1)
    expect(fake.globals.size).toBe(11)
    expect(report.media).toEqual({ created: 34, updated: 0, skipped: 0 })
  })

  it('druhé spustenie nič nezduplikuje ani neprepíše', async () => {
    const fake = createFakePayload()
    await seed(fake.payload, options)
    const before = JSON.stringify([...fake.collections, ...fake.globals])

    const report = await seed(fake.payload, options)

    expect(JSON.stringify([...fake.collections, ...fake.globals])).toBe(before)
    for (const counts of Object.values(report)) {
      expect(counts.created).toBe(0)
      expect(counts.updated).toBe(0)
    }
    expect(report['schedule-slots'].skipped).toBe(28)
    expect(report['global:home'].skipped).toBe(1)
  })

  it('--force prepíše obsah bez nových dokumentov', async () => {
    const fake = createFakePayload()
    await seed(fake.payload, options)
    const home = fake.globals.get('home') as { hero: { title: string } }
    home.hero.title = 'Zmenené v CMS'
    const training = fake.collections.get('trainings')![0]
    training.description = 'Zmenené v CMS'

    const report = await seed(fake.payload, { ...options, force: true })

    expect(fake.size('trainings')).toBe(8)
    expect(fake.size('media')).toBe(34)
    expect(report.trainings).toEqual({ created: 0, updated: 8, skipped: 0 })
    expect(training.description).toBe(TRAININGS[0].description)
    expect((fake.globals.get('home') as { hero: { title: string } }).hero.title).toBe(
      'Thajský box.\nOd roku 2015\nv tvojom meste.',
    )
  })

  it('nájde médium aj po premenovaní súboru Payloadom („-1“) a nezdvojí ho', async () => {
    const fake = createFakePayload()
    // osirelý súbor v /media po resete DB → Payload uloží „photo-01-1.jpg“
    fake.diskFiles.add('photo-01.jpg')
    await seed(fake.payload, options)
    await seed(fake.payload, options)
    expect(fake.size('media')).toBe(34)
    const names = fake.collections.get('media')!.map((d) => d.filename)
    expect(names.filter((n) => String(n).startsWith('photo-01'))).toEqual(['photo-01-1.jpg'])
  })

  it('každé volanie Local API má disableRevalidate', async () => {
    const fake = createFakePayload()
    await seed(fake.payload, options)
    expect(fake.contexts.length).toBeGreaterThan(0)
    expect(
      fake.contexts.every((c) => (c as { disableRevalidate?: boolean })?.disableRevalidate),
    ).toBe(true)
  })

  it('rozvrh: 7:00 Ranný Mix a 15:30 Thailand Mix sú vylúčené z prvého tréningu', () => {
    const excluded = SLOTS.filter((s) => s.exclude)
    expect(excluded).toHaveLength(8)
    expect(new Set(excluded.map((s) => `${s.time} ${s.training}`))).toEqual(
      new Set(['07:00 Ranný Mix', '15:30 Thailand Mix']),
    )
  })
})

describe('matchesSeedFilename', () => {
  it.each([
    ['photo-01.jpg', 'photo-01.jpg', true],
    ['photo-01.jpg', 'photo-01-1.jpg', true],
    ['photo-01.jpg', 'photo-01-12.jpg', true],
    ['photo-01.jpg', 'photo-03.jpg', false],
    ['photo-01.jpg', 'photo-01.png', false],
  ])('%s ~ %s → %s', (file, candidate, expected) => {
    expect(matchesSeedFilename(file, candidate)).toBe(expected)
  })
})
