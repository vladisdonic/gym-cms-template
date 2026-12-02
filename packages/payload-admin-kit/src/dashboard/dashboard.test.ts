import { describe, expect, it } from 'vitest'

import { dayPart, firstName, formatRelative, formatToday } from './format'
import {
  docTitle,
  latestDate,
  mergeRecent,
  type RecentItem,
  recentSelect,
  resolveQuickActions,
  whereQuery,
} from './resolve'

const TZ = 'Europe/Bratislava'
const opts = { locale: 'sk', timeZone: TZ, justNow: 'práve teraz' }
// Sobota 14. 11. 2026, 16:30 v Bratislave (UTC+1)
const now = new Date('2026-11-14T15:30:00Z')

describe('formatToday', () => {
  it('deň s veľkým písmenom a mesiac v genitíve', () => {
    expect(formatToday(now, opts)).toBe('Sobota 14. novembra')
  })

  it('počíta deň v zadanej časovej zóne', () => {
    // 23:30 UTC v piatok = 00:30 v sobotu v Bratislave
    expect(formatToday(new Date('2026-11-13T23:30:00Z'), opts)).toBe('Sobota 14. novembra')
  })
})

describe('formatRelative', () => {
  const ago = (ms: number) => new Date(now.getTime() - ms)

  it('minúty a hodiny v ten istý deň', () => {
    expect(formatRelative(ago(20_000), now, opts)).toBe('práve teraz')
    expect(formatRelative(ago(5 * 60_000), now, opts)).toBe('pred 5 min')
    expect(formatRelative(ago(2 * 3_600_000), now, opts)).toBe('pred 2 h')
  })

  it('včera podľa kalendára, nie podľa 24 hodín', () => {
    // 23:01 UTC = 00:01 v sobotu (dnes) / 22:59 UTC = 23:59 v piatok (včera)
    expect(formatRelative(new Date('2026-11-13T23:01:00Z'), now, opts)).toBe('pred 16 h')
    expect(formatRelative(new Date('2026-11-13T22:59:00Z'), now, opts)).toBe('včera')
    expect(formatRelative(new Date('2026-11-13T20:00:00Z'), now, opts)).toBe('včera')
  })

  it('starší dátum bez roka, z iného roka s rokom', () => {
    expect(formatRelative(new Date('2026-11-12T10:00:00Z'), now, opts)).toBe('12. 11.')
    expect(formatRelative(new Date('2025-11-12T10:00:00Z'), now, opts)).toBe('12. 11. 2025')
  })
})

describe('resolveQuickActions', () => {
  const href = (path: string) => `/admin${path}`

  it('odkazy na nový záznam, zoznam a global; ikony z options alebo nav', () => {
    const out = resolveQuickActions(
      [
        { label: 'Nový článok', description: 'Reportáž', collection: 'posts' },
        { label: 'Rozvrh', collection: 'slots', action: 'list' },
        { label: 'Cenník', global: 'pricing', icon: 'money' },
      ],
      { can: () => true, href, icons: { slots: 'calendar' } },
    )

    expect(out).toEqual([
      {
        key: 'create:posts',
        label: 'Nový článok',
        description: 'Reportáž',
        icon: 'plus',
        href: '/admin/collections/posts/create',
      },
      {
        key: 'list:slots',
        label: 'Rozvrh',
        description: undefined,
        icon: 'calendar',
        href: '/admin/collections/slots',
      },
      {
        key: 'global:pricing',
        label: 'Cenník',
        description: undefined,
        icon: 'money',
        href: '/admin/globals/pricing',
      },
    ])
  })

  it('vynechá akcie bez oprávnenia (create / read / update)', () => {
    const calls: string[] = []
    const out = resolveQuickActions(
      [
        { label: 'A', collection: 'posts' },
        { label: 'B', collection: 'posts', action: 'list' },
        { label: 'C', global: 'pricing' },
      ],
      {
        can: (type, slug, op) => {
          calls.push(`${type}:${slug}:${op}`)
          return op === 'read'
        },
        href,
      },
    )

    expect(calls).toEqual([
      'collections:posts:create',
      'collections:posts:read',
      'globals:pricing:update',
    ])
    expect(out.map((a) => a.label)).toEqual(['B'])
  })
})

describe('mergeRecent', () => {
  const item = (key: string, updatedAt: string): RecentItem => ({
    key,
    title: key,
    type: 'Článok',
    href: `/${key}`,
    icon: 'doc',
    updatedAt,
    status: 'published',
  })

  it('zoradí zostupne podľa updatedAt, vynechá neplatné dátumy a oreže na limit', () => {
    const out = mergeRecent(
      [
        item('a', '2026-11-10T10:00:00Z'),
        item('b', '2026-11-14T10:00:00Z'),
        item('x', ''),
        item('c', '2026-11-12T10:00:00Z'),
      ],
      2,
    )
    expect(out.map((i) => i.key)).toEqual(['b', 'c'])
  })
})

describe('docTitle', () => {
  it('useAsTitle, potom názov súboru, potom ID', () => {
    expect(docTitle({ id: 1, name: ' Diana ' }, 'name')).toBe('Diana')
    expect(docTitle({ id: 2, name: '' }, 'name')).toBe('2')
    expect(docTitle({ id: 3, filename: 'foto.jpg' }, 'id')).toBe('foto.jpg')
    expect(docTitle({ id: 4 }, 'id')).toBe('4')
  })
})

describe('recentSelect', () => {
  it('len polia karty: názov, čas, stav konceptu, súbor', () => {
    expect(recentSelect('title', { drafts: true })).toEqual({
      title: true,
      updatedAt: true,
      _status: true,
    })
    expect(recentSelect('id')).toEqual({ updatedAt: true })
    expect(recentSelect('alt', { upload: true })).toEqual({
      alt: true,
      updatedAt: true,
      filename: true,
    })
  })
})

describe('pozdrav na prehľade', () => {
  it('časť dňa v zadanej časovej zóne', () => {
    // UTC+1 v Bratislave
    expect(dayPart(new Date('2026-11-14T02:59:00Z'), TZ)).toBe('evening') // 3:59
    expect(dayPart(new Date('2026-11-14T03:00:00Z'), TZ)).toBe('morning') // 4:00
    expect(dayPart(new Date('2026-11-14T08:59:00Z'), TZ)).toBe('morning') // 9:59
    expect(dayPart(new Date('2026-11-14T09:00:00Z'), TZ)).toBe('day') // 10:00
    expect(dayPart(new Date('2026-11-14T16:59:00Z'), TZ)).toBe('day') // 17:59
    expect(dayPart(new Date('2026-11-14T17:00:00Z'), TZ)).toBe('evening') // 18:00
    expect(dayPart(new Date('2026-11-14T22:30:00Z'), TZ)).toBe('evening') // 23:30
  })

  it('krstné meno bez titulov; bez mena null', () => {
    expect(firstName('Ján Novák')).toBe('Ján')
    expect(firstName('  Ing. Jana Nováková ')).toBe('Jana')
    expect(firstName('')).toBeNull()
    expect(firstName(undefined)).toBeNull()
  })
})

describe('whereQuery', () => {
  it('vnorený where → query string zoznamu v admine', () => {
    expect(decodeURIComponent(whereQuery({ _status: { equals: 'draft' } }))).toBe(
      'where[_status][equals]=draft',
    )
    expect(
      decodeURIComponent(whereQuery({ or: [{ alt: { exists: false } }, { alt: { equals: '' } }] })),
    ).toBe('where[or][0][alt][exists]=false&where[or][1][alt][equals]=')
  })

  it('hodnoty sa kódujú', () => {
    expect(whereQuery({ title: { like: 'a&b' } })).toBe('where%5Btitle%5D%5Blike%5D=a%26b')
  })
})

describe('latestDate', () => {
  it('najnovší platný dátum, nevalidné a prázdne preskočí', () => {
    expect(
      latestDate([
        '2026-11-10T10:00:00Z',
        undefined,
        'nezmysel',
        '2026-11-12T08:00:00Z',
        null,
      ])?.toISOString(),
    ).toBe('2026-11-12T08:00:00.000Z')
    expect(latestDate([])).toBeUndefined()
    expect(latestDate([undefined, 'x'])).toBeUndefined()
  })
})
