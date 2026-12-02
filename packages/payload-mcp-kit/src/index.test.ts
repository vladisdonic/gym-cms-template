import type { CollectionConfig, Config } from 'payload'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { pluginEntities, selectEntities, toCamelCase } from './entities'
import { BASE_INSTRUCTIONS, mcpKit } from './index'
import { KEYS_SLUG } from './keys'

const config = {
  secret: 'x',
  admin: { user: 'users' },
  collections: [
    { slug: 'users', auth: true, fields: [] },
    {
      slug: 'posts',
      labels: { singular: 'Článok', plural: 'Články' },
      admin: { description: 'Blog klubu' },
      versions: { drafts: true },
      fields: [{ name: 'content', type: 'richText' }],
    },
    { slug: 'schedule-slots', labels: { plural: { sk: 'Rozvrh', en: 'Schedule' } }, fields: [] },
    {
      slug: 'media',
      upload: { mimeTypes: ['image/*'] },
      fields: [
        { name: 'alt', type: 'text', required: true },
        { name: 'caption', type: 'text', label: 'Popiska' },
        { name: 'archiveTone', type: 'checkbox', label: 'Archívny tón' },
        { name: 'sizes', type: 'group', fields: [] },
      ],
    },
    { slug: 'payload-jobs', fields: [] },
  ],
  globals: [
    { slug: 'pricing', label: 'Cenník', fields: [] },
    { slug: 'site', label: 'Web', fields: [] },
  ],
} as unknown as Config

const options = { name: 'Test web', instructions: 'Web testu.' }

describe('selectEntities', () => {
  it('vyberie obsah, médiá a globaly; bez auth a payload-*', () => {
    const { collections, globals } = selectEntities(config, options)
    expect(collections.map((c) => [c.slug, c.kind])).toEqual([
      ['posts', 'content'],
      ['schedule-slots', 'content'],
      ['media', 'upload'],
    ])
    expect(globals.map((g) => g.slug)).toEqual(['pricing', 'site'])
  })

  it('popis z labels a admin.description, pri draftoch poznámka o draft', () => {
    const { collections } = selectEntities(config, options)
    expect(collections[0].description).toMatch(/^Články — Blog klubu\. Má koncepty/)
    expect(collections[1].description).toBe('Rozvrh')
  })

  it('exclude a vlastné popisy', () => {
    const { collections, globals } = selectEntities(config, {
      ...options,
      exclude: ['site', 'schedule-slots'],
      descriptions: { pricing: 'Ceny permanentiek' },
    })
    expect(collections.map((c) => c.slug)).toEqual(['posts', 'media'])
    expect(globals).toEqual([
      { slug: 'pricing', title: 'Cenník', description: 'Ceny permanentiek', drafts: false },
    ])
  })

  it('kolízia poľa v kľúči medzi kolekciou a globalom zastaví štart', () => {
    const clash = {
      ...config,
      globals: [{ slug: 'schedule_slots', fields: [] }],
    } as unknown as Config
    expect(() => selectEntities(clash, options)).toThrow(/scheduleSlots/)
  })

  it('pluginEntities: obsah bez delete, médiá len find, globaly find/update', () => {
    const out = pluginEntities(selectEntities(config, options))
    expect(out.collections?.posts?.enabled).toEqual({
      find: true,
      create: true,
      update: true,
      delete: false,
    })
    expect(out.collections?.media?.enabled).toEqual({ find: true })
    expect(out.globals?.pricing?.enabled).toEqual({ find: true, update: true })
  })

  it('toCamelCase ako plugin', () => {
    expect(toCamelCase('schedule-slots')).toBe('scheduleSlots')
    expect(toCamelCase('city_support')).toBe('citySupport')
  })
})

describe('mcpKit', () => {
  afterEach(() => vi.unstubAllEnvs())

  const run = async (env: string | undefined) => {
    vi.stubEnv('MCP_ENABLED', env)
    return mcpKit({ ...options, adminGroup: 'Nastavenia', isAdmin: () => false })(
      structuredClone(config),
    )
  }

  const keys = (out: Config) =>
    out.collections?.find((c) => c.slug === KEYS_SLUG) as CollectionConfig

  it('vypnutý: kolekcia kľúčov ostane (schéma), skrytá, bez endpointu /mcp', async () => {
    const out = await run(undefined)
    expect(keys(out)).toBeDefined()
    expect(keys(out).admin?.hidden).toBe(true)
    expect(out.endpoints?.some((e) => e.path === '/mcp') ?? false).toBe(false)
  })

  it('zapnutý: endpoint /mcp a kolekcia kľúčov v skupine', async () => {
    const out = await run('true')
    expect(out.endpoints?.filter((e) => e.path === '/mcp').map((e) => e.method)).toEqual([
      'post',
      'get',
    ])
    const collection = keys(out)
    expect(collection.admin?.group).toBe('Nastavenia')
    expect(collection.admin?.hidden).toBeUndefined()
    expect(collection.labels?.plural).toBe('Prístupy pre AI')
    const names = collection.fields.flatMap((f) => ('name' in f ? [f.name] : []))
    expect(names).toEqual(expect.arrayContaining(['user', 'label', 'source', 'oauthJti']))
  })

  it('oprávnenia v kľúči: názov kolekcie, slovenské checkboxy zapnuté', async () => {
    const collection = keys(await run('true'))
    const posts = collection.fields.find(
      (f) => f.type === 'collapsible' && f.label === 'Články',
    ) as {
      fields: Array<{ fields: Array<{ name: string; label: string; defaultValue: unknown }> }>
    }
    expect(posts).toBeDefined()
    expect(posts.fields[0].fields.map((f) => [f.name, f.label, f.defaultValue])).toEqual([
      ['find', 'Čítať', true],
      ['create', 'Vytvárať', true],
      ['update', 'Upravovať', true],
    ])
    const tools = collection.fields.find(
      (f) => f.type === 'collapsible' && f.label === 'Nástroje',
    ) as { fields: Array<{ fields: Array<{ name: string; label: string }> }> }
    expect(tools.fields[0].fields.map((f) => [f.name, f.label])).toEqual([
      ['readRichText', 'Čítať texty (Markdown)'],
      ['writeRichText', 'Upravovať texty (Markdown)'],
      ['describeFields', 'Zisťovať polia a bloky'],
      ['patchFields', 'Upravovať hodnoty a bloky'],
      ['locate', 'Hľadať texty na webe'],
      ['uploadMediaFromUrl', 'Nahrávať fotky z URL'],
    ])
  })

  it('kľúč: vlastník alebo admin', async () => {
    const collection = keys(await run('true'))
    const read = collection.access?.read as (args: unknown) => unknown
    expect(read({ req: { user: null } })).toBe(false)
    expect(read({ req: { user: { id: 7 } } })).toEqual({ user: { equals: 7 } })
  })

  it('OAuth endpointy a schválenie v admine len pri zapnutom MCP', async () => {
    const paths = (out: Config) => (out.endpoints ?? []).map((e) => `${e.method} ${e.path}`)
    const on = await run('true')
    expect(paths(on)).toEqual(
      expect.arrayContaining([
        'post /mcp-oauth/register',
        'post /mcp-oauth/approve',
        'post /mcp-oauth/token',
      ]),
    )
    expect(on.admin?.components?.views?.mcpAuthorize).toMatchObject({
      path: '/mcp/authorize',
      Component: { path: '@gym-cms/mcp/rsc#McpAuthorizeView' },
    })
    const off = await run(undefined)
    expect(paths(off).filter((p) => p.includes('mcp-oauth'))).toEqual([])
    // View ostáva (stabilný importMap), sám vráti 404.
    expect(off.admin?.components?.views?.mcpAuthorize).toMatchObject({ path: '/mcp/authorize' })
    expect(off.endpoints?.some((e) => e.path === '/mcp') ?? false).toBe(false)
  })

  it('pravidlá práce sú v inštrukciách', () => {
    for (const tool of [
      'read_rich_text',
      'upload_media_from_url',
      'patch_fields',
      'describe_fields',
      'locate',
    ]) {
      expect(BASE_INSTRUCTIONS).toContain(tool)
    }
    expect(BASE_INSTRUCTIONS).toContain('`draft: false`')
    // Nástroje pluginu bez draft nepublikujú (M4a, kap. 2 specu) — inštrukcie to netvrdia.
    expect(BASE_INSTRUCTIONS).not.toMatch(/bez `draft: true` sa hneď prejaví/)
  })

  it('OAuth kľúč dostane aj nové nástroje M4a', async () => {
    const { fullCapabilities } = await import('./capabilities')
    const caps = fullCapabilities(pluginEntities(selectEntities(config, options)), [
      'describe_fields',
      'patch_fields',
      'locate',
    ])
    expect(caps['payload-mcp-tool']).toEqual({
      describeFields: true,
      patchFields: true,
      locate: true,
    })
  })
})
