import { describe, expect, it } from 'vitest'

import { defaultCommandLabels as labels } from './labels'
import {
  assembleGroups,
  buildStatic,
  type CommandEntity,
  docGroupsFor,
  docItems,
  entitiesFromConfig,
  fill,
  filterStatic,
  flattenGroups,
  highlightParts,
  indexForKey,
  isCommandShortcut,
  isNewWindowEnter,
  isPreviewShortcut,
  matches,
  moveIndex,
  normalize,
  searchQuery,
  newLabelsFrom,
  searchTargets,
  withContext,
} from './model'

const href = (path: `/${string}`) => `/admin${path === '/' ? '' : path}`

const config = {
  collections: [
    {
      slug: 'posts',
      labels: { singular: { sk: 'Článok' }, plural: { sk: 'Články' } },
      admin: { group: 'Obsah', useAsTitle: 'title' },
    },
    {
      slug: 'trainers',
      labels: { singular: 'Tréner', plural: 'Tréneri' },
      admin: { group: 'Klub', useAsTitle: 'name' },
    },
    { slug: 'media', labels: { singular: 'Médium', plural: 'Médiá' }, admin: { group: 'Obsah' } },
    { slug: 'payload-preferences', labels: { singular: 'P', plural: 'P' } },
    { slug: 'secret', labels: { singular: 'S', plural: 'S' }, admin: { hidden: true } },
  ],
  globals: [
    { slug: 'pricing', label: 'Cenník', admin: { group: 'Stránky' } },
    { slug: 'first-training', label: 'Stránka Prvý tréning', admin: { group: 'Stránky' } },
    { slug: 'site', label: 'Nastavenia webu' },
  ],
}

const all = () => true
const entities = entitiesFromConfig(config, all, { language: 'sk' })

describe('paleta ⌘K — entity z configu', () => {
  it('preloží popisky, vynechá interné a skryté kolekcie', () => {
    expect(entities.map((e) => e.slug)).toEqual([
      'posts',
      'trainers',
      'media',
      'pricing',
      'first-training',
      'site',
    ])
    expect(entities[0]).toEqual<CommandEntity>({
      type: 'collections',
      slug: 'posts',
      label: 'Článok',
      plural: 'Články',
      group: 'Obsah',
      titleField: 'title',
    })
    expect(entities.find((e) => e.slug === 'site')?.group).toBeNull()
  })

  it('bez oprávnenia na čítanie entitu vynechá', () => {
    const out = entitiesFromConfig(config, (type, slug) => slug !== 'trainers')
    expect(out.some((e) => e.slug === 'trainers')).toBe(false)
  })

  it('kolekcia s useAsTitle „id“ nemá pole na hľadanie', () => {
    const out = entitiesFromConfig(
      { collections: [{ slug: 'x', admin: { useAsTitle: 'id' } }], globals: [] },
      all,
    )
    expect(out[0].titleField).toBeUndefined()
  })
})

describe('paleta ⌘K — statické položky a filtrovanie', () => {
  const statics = buildStatic({
    entities,
    actions: [
      { label: 'Nový článok', description: 'Reportáž, novinka', collection: 'posts' },
      { label: 'Upraviť cenník', global: 'pricing' },
      { label: 'Nový tréner', collection: 'trainers' },
    ],
    can: (type, slug, op) => !(slug === 'trainers' && op === 'create'),
    icons: { posts: 'doc', pricing: 'money' },
    labels,
    href,
  })

  it('navigácia: prehľad a zoznamy kolekcií so skupinou', () => {
    expect(statics.goTo.map((i) => [i.label, i.sub, i.href])).toEqual([
      ['Prehľad', undefined, '/admin'],
      ['Články', 'Obsah', '/admin/collections/posts'],
      ['Tréneri', 'Klub', '/admin/collections/trainers'],
      ['Médiá', 'Obsah', '/admin/collections/media'],
    ])
    expect(statics.goTo[1].icon).toBe('doc')
    expect(statics.goTo[2].icon).toBe('folder')
  })

  it('globaly: skupina ako popiska, bez skupiny „Stránka“', () => {
    expect(statics.globals.map((i) => [i.label, i.sub, i.href])).toEqual([
      ['Cenník', 'Stránky', '/admin/globals/pricing'],
      ['Stránka Prvý tréning', 'Stránky', '/admin/globals/first-training'],
      ['Nastavenia webu', 'Stránka', '/admin/globals/site'],
    ])
  })

  it('akcie podľa oprávnení („Nový tréner“ bez create vypadne), na konci príkazy', () => {
    expect(statics.actions.map((i) => [i.label, i.href, i.icon])).toEqual([
      ['Nový článok', '/admin/collections/posts/create', 'plus'],
      ['Upraviť cenník', '/admin/globals/pricing', 'money'],
      ['Prepnúť tmavý režim', '', 'moon'],
    ])
    expect(statics.actions[2].run).toBe('theme')
  })

  it('príkaz „Otvoriť web“ s doménou, len keď je adresa webu', () => {
    const withSite = buildStatic({
      entities,
      actions: [],
      can: () => true,
      labels,
      href,
      site: { url: 'https://example.com', domain: 'example.com' },
    })
    expect(withSite.actions.map((i) => [i.label, i.href, i.external])).toEqual([
      ['Prepnúť tmavý režim', '', undefined],
      ['Otvoriť web example.com', 'https://example.com', true],
    ])
    const noDomain = buildStatic({
      entities,
      actions: [],
      can: () => true,
      labels,
      href,
      site: { url: '/' },
    })
    expect(noDomain.actions[1].label).toBe('Otvoriť web /')
  })

  it('bez dotazu: navigácia a akcie, globaly skryté', () => {
    const out = filterStatic(statics, '  ', labels)
    expect(out.before.map((g) => g.label)).toEqual(['Prejsť na'])
    expect(out.actions?.label).toBe('Príkazy')
    expect(out.actions?.items).toHaveLength(3)
  })

  it('príkazy pri dotaze: len zhodné, inak všetky', () => {
    expect(filterStatic(statics, 'tmav', labels).actions?.items.map((i) => i.label)).toEqual([
      'Prepnúť tmavý režim',
    ])
    expect(filterStatic(statics, 'spolu', labels).actions?.items).toHaveLength(3)
  })

  it('s dotazom: zhoda bez diakritiky v názve aj skupine; akcie ostávajú', () => {
    const cen = filterStatic(statics, 'cen', labels)
    expect(cen.before).toEqual([
      expect.objectContaining({
        id: 'globals',
        items: [expect.objectContaining({ label: 'Cenník' })],
      }),
    ])
    expect(cen.actions?.items.map((i) => i.label)).toEqual(['Upraviť cenník'])

    const treneri = filterStatic(statics, 'TRENERI', labels)
    expect(treneri.before[0].items.map((i) => i.label)).toEqual(['Tréneri'])

    const pages = filterStatic(statics, 'stránky', labels)
    expect(pages.before.find((g) => g.id === 'globals')?.items).toHaveLength(2)
  })

  it('skratky G + písmeno pri prehľade, zoznamoch a globaloch a príkaz „Klávesové skratky“', () => {
    const keyed = buildStatic({
      entities,
      actions: [],
      can: () => true,
      labels,
      href,
      goTo: { home: 'p', posts: 'c', site: 'w' },
    })
    expect(keyed.goTo.map((i) => [i.id, i.keys])).toEqual([
      ['home', 'g p'],
      ['list:posts', 'g c'],
      ['list:trainers', undefined],
      ['list:media', undefined],
    ])
    expect(keyed.globals.find((i) => i.id === 'global:site')?.keys).toBe('g w')
    expect(keyed.actions.map((i) => i.id)).toEqual(['cmd:theme', 'cmd:shortcuts'])
    expect(keyed.actions[1]).toMatchObject({ run: 'shortcuts', keys: '?', icon: 'keyboard' })
    // bez mapy (skratky vypnuté) príkaz nie je
    expect(statics.actions.map((i) => i.id)).not.toContain('cmd:shortcuts')
  })

  it('kontext: „Nový …“ navrchu v kolekcii, rýchla akcia sa presunie bez duplicity', () => {
    const can = (_type: string, slug: string) => slug !== 'media'
    const inPosts = withContext(statics, { slug: 'posts', entities, can, href, labels })
    expect(inPosts.context).toEqual([
      expect.objectContaining({
        label: 'Nový článok',
        href: '/admin/collections/posts/create',
        keys: 'n',
      }),
    ])
    expect(inPosts.actions.map((i) => i.label)).not.toContain('Nový článok')
    expect(filterStatic(inPosts, '', labels).before.map((g) => g.id)).toEqual(['context', 'goto'])
    expect(filterStatic(inPosts, 'novy', labels).before[0].items[0].label).toBe('Nový článok')

    const inTrainers = withContext(statics, { slug: 'trainers', entities, can, href, labels })
    expect(inTrainers.context).toEqual([
      expect.objectContaining({ label: 'Nový záznam', sub: 'Tréneri', icon: 'plus' }),
    ])

    const own = withContext(statics, {
      slug: 'trainers',
      entities,
      can,
      href,
      labels,
      newLabels: { trainers: 'Nový tréner', posts: 'Nový príspevok' },
    })
    expect(own.context?.[0]).toMatchObject({ label: 'Nový tréner', icon: 'plus' })
    expect(own.context?.[0].sub).toBeUndefined()
    const ownPosts = withContext(statics, {
      slug: 'posts',
      entities,
      can,
      href,
      labels,
      newLabels: { posts: 'Nový príspevok' },
    })
    expect(ownPosts.context?.[0].label).toBe('Nový príspevok')
    expect(ownPosts.actions.map((i) => i.label)).not.toContain('Nový článok')

    expect(withContext(statics, { slug: 'media', entities, can, href, labels })).toBe(statics)
    expect(withContext(statics, { slug: null, entities, can, href, labels })).toBe(statics)
    expect(withContext(statics, { slug: 'unknown', entities, can, href, labels })).toBe(statics)
  })

  it('poradie skupín: navigácia, výsledky z kolekcií, akcie; prázdne vypadnú', () => {
    const docs = [{ id: 'docs:posts', label: 'Články', items: [] }]
    const groups = assembleGroups(filterStatic(statics, 'cen', labels), [
      ...docs,
      {
        id: 'docs:trainers',
        label: 'Tréneri',
        items: [{ id: 'x', label: 'Cenek', href: '/x', icon: 'users' }],
      },
    ])
    expect(groups.map((g) => g.id)).toEqual(['globals', 'docs:trainers', 'actions'])
    expect(flattenGroups(groups).map((i) => i.label)).toEqual(['Cenník', 'Cenek', 'Upraviť cenník'])
  })
})

describe('paleta ⌘K — hľadanie v kolekciách', () => {
  it('normalize a matches: malé písmená, bez diakritiky, všetky slová', () => {
    expect(normalize('  Cenník ŽENY ')).toBe('cennik zeny')
    expect(matches('zapasovy vecer', 'Zápasový večer: od šatne')).toBe(true)
    expect(matches('zapasovy praha', 'Zápasový večer')).toBe(false)
    expect(matches('', 'čokoľvek')).toBe(true)
    expect(matches('klub', 'Tréneri', 'Klub')).toBe(true)
  })

  it('searchTargets: z options v danom poradí, len s poľom na názov', () => {
    expect(
      searchTargets(entities, ['trainers', 'media', 'neznama', 'posts']).map((t) => t.slug),
    ).toEqual(['trainers', 'posts'])
    expect(searchTargets(entities, undefined, { posts: 'doc' })).toEqual([
      { slug: 'posts', titleField: 'title', label: 'Články', sub: 'Článok', icon: 'doc' },
      { slug: 'trainers', titleField: 'name', label: 'Tréneri', sub: 'Tréner', icon: 'folder' },
    ])
  })

  it('searchQuery: like na poli s názvom, select, limit, bez prepojení, drafty, bez počtu', () => {
    const params = new URLSearchParams(
      searchQuery({ titleField: 'title', query: ' turnaj ', limit: 5 }),
    )
    expect(Object.fromEntries(params)).toEqual({
      'where[title][like]': 'turnaj',
      'select[title]': 'true',
      limit: '5',
      depth: '0',
      sort: '-updatedAt',
      draft: 'true',
      pagination: 'false',
    })
  })

  it('docItems: odkaz na detail, prázdny názov, neplatné dokumenty vynechá', () => {
    const target = searchTargets(entities, ['posts'], { posts: 'doc' })[0]
    const items = docItems(
      target,
      [{ id: 7, title: 'Zápasový večer' }, { id: 'a b', title: '  ' }, null, { title: 'bez id' }],
      href,
      labels.untitled,
    )
    expect(items).toEqual([
      {
        id: 'doc:posts:7',
        label: 'Zápasový večer',
        sub: 'Článok',
        href: '/admin/collections/posts/7',
        icon: 'doc',
      },
      {
        id: 'doc:posts:a b',
        label: 'Bez názvu',
        sub: 'Článok',
        href: '/admin/collections/posts/a%20b',
        icon: 'doc',
      },
    ])
  })
})

describe('paleta ⌘K — výsledky počas písania', () => {
  const groups = [
    {
      id: 'docs:posts',
      label: 'Články',
      items: [
        { id: 'a', label: 'Turnaj Trinec', href: '/a', icon: 'doc' as const },
        { id: 'b', label: 'Turnaj Praha', href: '/b', icon: 'doc' as const },
      ],
    },
  ]

  it('výsledky k aktuálnemu dotazu celé, bez dotazu nič', () => {
    expect(docGroupsFor({ query: 'turnaj', groups }, ' turnaj ')).toEqual(groups)
    expect(docGroupsFor({ query: 'turnaj', groups }, '')).toEqual([])
  })

  it('starší dotaz: len zhodné záznamy, prázdne skupiny vypadnú', () => {
    expect(
      docGroupsFor({ query: 'turnaj', groups }, 'turnaj tri')[0].items.map((i) => i.id),
    ).toEqual(['a'])
    expect(docGroupsFor({ query: 'turnaj', groups }, 'cennik')).toEqual([])
  })
})

describe('paleta ⌘K — klávesnica', () => {
  it('⌘K aj Ctrl+K, nie so Shift/Alt; kód klávesu pre iné rozloženia', () => {
    expect(isCommandShortcut({ key: 'k', metaKey: true })).toBe(true)
    expect(isCommandShortcut({ key: 'K', ctrlKey: true })).toBe(true)
    expect(isCommandShortcut({ key: 'ĸ', code: 'KeyK', metaKey: true })).toBe(true)
    expect(isCommandShortcut({ key: 'k' })).toBe(false)
    expect(isCommandShortcut({ key: 'k', metaKey: true, shiftKey: true })).toBe(false)
    expect(isCommandShortcut({ key: 'k', ctrlKey: true, altKey: true })).toBe(false)
  })

  it('⌘\\ aj Ctrl+\\; na SK klávesnici s Alt podľa kódu', () => {
    expect(isPreviewShortcut({ key: '\\', metaKey: true })).toBe(true)
    expect(isPreviewShortcut({ key: '\\', ctrlKey: true })).toBe(true)
    expect(isPreviewShortcut({ key: '«', code: 'Backslash', metaKey: true, altKey: true })).toBe(
      true,
    )
    expect(isPreviewShortcut({ key: '\\' })).toBe(false)
    expect(isPreviewShortcut({ key: '|', metaKey: true, shiftKey: true })).toBe(false)
  })

  it('šípky v kruhu, prázdny zoznam = -1, iné klávesy nemenia výber', () => {
    expect(moveIndex(0, 1, 3)).toBe(1)
    expect(moveIndex(2, 1, 3)).toBe(0)
    expect(moveIndex(0, -1, 3)).toBe(2)
    expect(moveIndex(-1, 1, 3)).toBe(0)
    expect(moveIndex(-1, -1, 3)).toBe(2)
    expect(moveIndex(0, 1, 0)).toBe(-1)
    expect(indexForKey('ArrowDown', 1, 4)).toBe(2)
    expect(indexForKey('ArrowUp', 0, 4)).toBe(3)
    expect(indexForKey('Home', 3, 4)).toBeNull()
    expect(indexForKey('a', 3, 4)).toBeNull()
  })

  it('fill dosadí hodnoty a neznáme ponechá', () => {
    expect(fill(labels.empty, { query: 'xyz' })).toBe('Pre „xyz“ sa nič nenašlo.')
    expect(fill('{count} z {total}', { count: 3 })).toBe('3 z {total}')
  })
})

describe('paleta ⌘K — zvýraznenie zhody a ⌘↵', () => {
  const marked = (text: string, query: string) =>
    highlightParts(text, query)
      .filter((p) => p.match)
      .map((p) => p.text)

  it('zhoda bez diakritiky a veľkosti písmen, pôvodný text ostane', () => {
    expect(highlightParts('Ako prebieha spolupráca', 'spolu')).toEqual([
      { text: 'Ako prebieha ', match: false },
      { text: 'spolu', match: true },
      { text: 'práca', match: false },
    ])
    expect(marked('Tréneri', 'TREN')).toEqual(['Trén'])
    expect(marked('Cenník', 'cennik')).toEqual(['Cenník'])
  })

  it('viac slov dotazu aj opakovaný výskyt; bez dotazu bez zvýraznenia', () => {
    expect(marked('Stránka Prvý tréning', 'tre str')).toEqual(['Str', 'tré'])
    expect(marked('ana a ana', 'ana')).toEqual(['ana', 'ana'])
    expect(highlightParts('Prehľad', '  ')).toEqual([{ text: 'Prehľad', match: false }])
    expect(highlightParts('', 'x')).toEqual([])
  })

  it('slovo sa nezhoduje cez medzeru', () => {
    expect(marked('a b', 'ab')).toEqual([])
  })

  it('⌘↵ / Ctrl+Enter otvorí v novom okne', () => {
    expect(isNewWindowEnter({ key: 'Enter', metaKey: true })).toBe(true)
    expect(isNewWindowEnter({ key: 'Enter', ctrlKey: true })).toBe(true)
    expect(isNewWindowEnter({ key: 'Enter' })).toBe(false)
    expect(isNewWindowEnter({ key: 'k', metaKey: true })).toBe(false)
  })
})

describe('newLabelsFrom', () => {
  it('texty z rýchlych akcií „create“, vlastné majú prednosť; zoznam a global nie', () => {
    expect(
      newLabelsFrom(
        [
          { label: 'Nový článok', collection: 'posts' },
          { label: 'Zmeniť rozvrh', collection: 'schedule-slots', action: 'list' },
          { label: 'Upraviť cenník', global: 'pricing' },
          { label: 'Nová stránka', collection: 'pages', action: 'create' },
        ],
        { pages: 'Nová landing stránka', trainers: 'Nový tréner' },
      ),
    ).toEqual({ posts: 'Nový článok', pages: 'Nová landing stránka', trainers: 'Nový tréner' })
    expect(newLabelsFrom([])).toEqual({})
  })
})
