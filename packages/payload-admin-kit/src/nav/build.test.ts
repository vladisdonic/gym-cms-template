import { describe, expect, it } from 'vitest'

import { buildNav, countableSlugs, isActiveHref, type NavEntity, roleLabel } from './build'

const href = (type: string, slug: string) => `/admin/${type}/${slug}`

const entities: NavEntity[] = [
  { slug: 'trainings', type: 'collections', label: 'Tréningy', group: 'Klub' },
  { slug: 'schedule-slots', type: 'collections', label: 'Rozvrh', group: 'Klub' },
  { slug: 'posts', type: 'collections', label: 'Články', group: 'Obsah' },
  { slug: 'media', type: 'collections', label: 'Médiá', group: 'Obsah' },
  { slug: 'users', type: 'collections', label: 'Používatelia', group: 'Nastavenia' },
  { slug: 'notes', type: 'collections', label: 'Poznámky', group: null },
  { slug: 'site', type: 'globals', label: 'Nastavenia webu', group: 'Nastavenia' },
  { slug: 'home', type: 'globals', label: 'Úvod', group: 'Stránky' },
  { slug: 'pricing', type: 'globals', label: 'Cenník', group: 'Stránky' },
]

describe('buildNav', () => {
  it('bez options zoskupí podľa admin.group v poradí prvého výskytu', () => {
    const { sections, footer } = buildNav(entities, {}, href)

    expect(sections.map((s) => s.label)).toEqual(['Klub', 'Obsah', 'Nastavenia', null, 'Stránky'])
    expect(sections[0].items.map((i) => i.kind === 'link' && i.slug)).toEqual([
      'trainings',
      'schedule-slots',
    ])
    expect(footer).toEqual([])
  })

  it('položka má odkaz, predvolenú ikonu a počet len pri kolekciách', () => {
    const { sections } = buildNav(entities, {}, href)
    const [trainings] = sections[0].items
    const home = sections[4].items[0]

    expect(trainings).toEqual({
      kind: 'link',
      slug: 'trainings',
      type: 'collections',
      label: 'Tréningy',
      href: '/admin/collections/trainings',
      icon: 'folder',
      countable: true,
    })
    expect(home).toMatchObject({ href: '/admin/globals/home', countable: false })
  })

  it('ikony, poradie v skupine a skryté počty z options', () => {
    const { sections } = buildNav(
      entities,
      {
        icons: { 'schedule-slots': 'calendar', trainings: 'bolt' },
        order: ['schedule-slots'],
        hideCounts: ['media'],
      },
      href,
    )

    expect(sections[0].items).toMatchObject([
      { slug: 'schedule-slots', icon: 'calendar' },
      { slug: 'trainings', icon: 'bolt' },
    ])
    expect(sections[1].items).toMatchObject([
      { slug: 'posts', countable: true },
      { slug: 'media', countable: false },
    ])
  })

  it('pätička v poradí options; skupina, ktorá ostane prázdna, zmizne', () => {
    const { sections, footer } = buildNav(entities, { footer: ['site', 'users', 'missing'] }, href)

    expect(footer.map((l) => l.slug)).toEqual(['site', 'users'])
    expect(sections.map((s) => s.label)).not.toContain('Nastavenia')
  })

  it('priečinok vnútri inej skupiny s počtom položiek', () => {
    const { sections } = buildNav(
      entities,
      { folders: { Stránky: { icon: 'tag', in: 'Obsah' } } },
      href,
    )

    expect(sections.map((s) => s.label)).toEqual(['Klub', 'Obsah', 'Nastavenia', null])
    const folder = sections[1].items[2]
    expect(folder).toMatchObject({ kind: 'folder', label: 'Stránky', icon: 'tag', open: false })
    expect(folder.kind === 'folder' && folder.items.map((l) => l.slug)).toEqual(['home', 'pricing'])
  })

  it('priečinok bez rodiča je samostatná sekcia bez nadpisu', () => {
    const { sections } = buildNav(entities, { folders: { Stránky: { open: true } } }, href)
    const last = sections.at(-1)

    expect(last?.label).toBeNull()
    expect(last?.items[0]).toMatchObject({ kind: 'folder', icon: 'folder', open: true })
  })

  it('countableSlugs zahrnie kolekcie zo sekcií, priečinkov aj pätičky', () => {
    const model = buildNav(
      entities,
      { footer: ['users', 'site'], hideCounts: ['media'], folders: { Stránky: { in: 'Obsah' } } },
      href,
    )
    expect(countableSlugs(model)).toEqual([
      'trainings',
      'schedule-slots',
      'posts',
      'notes',
      'users',
    ])
  })
})

describe('isActiveHref', () => {
  it('zoznam, detail aj podstránka sú aktívne, iná kolekcia s rovnakým začiatkom nie', () => {
    const h = '/admin/collections/posts'
    expect(isActiveHref('/admin/collections/posts', h)).toBe(true)
    expect(isActiveHref('/admin/collections/posts/12', h)).toBe(true)
    expect(isActiveHref('/admin/collections/posts-archive', h)).toBe(false)
    expect(isActiveHref('/admin', h)).toBe(false)
  })
})

describe('roleLabel', () => {
  const fields = [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      options: [
        { label: { sk: 'Administrátor', en: 'Admin' }, value: 'admin' },
        { label: 'Editor', value: 'editor' },
        'guest',
      ],
    },
  ]
  const t = (label: unknown) =>
    typeof label === 'string' ? label : ((label as Record<string, string>).sk ?? '')

  it('popisok zvolenej možnosti (aj preložený, aj z poľa hodnôt)', () => {
    expect(roleLabel(fields, 'role', 'admin', t)).toBe('Administrátor')
    expect(roleLabel(fields, 'role', 'editor', t)).toBe('Editor')
    expect(roleLabel(fields, 'role', ['editor', 'admin'], t)).toBe('Editor')
    expect(roleLabel(fields, 'role', 'guest', t)).toBe('guest')
  })

  it('bez poľa, s iným typom poľa alebo neznámou hodnotou null', () => {
    expect(roleLabel(fields, 'roles', 'admin', t)).toBeNull()
    expect(roleLabel(fields, 'name', 'admin', t)).toBeNull()
    expect(roleLabel(fields, 'role', 'owner', t)).toBeNull()
    expect(roleLabel(fields, 'role', undefined, t)).toBeNull()
  })
})
