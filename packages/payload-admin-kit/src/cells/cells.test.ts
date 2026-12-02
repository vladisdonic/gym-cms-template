import type { DefaultServerCellComponentProps, Payload } from 'payload'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { personCell, pillCell, timeCell, toggleCell } from './config'
import { initials, translate } from '../shared/text'
import { Avatar } from './Pill'
import { PersonCell } from './PersonCell'
import { PillCell } from './PillCell'
import { createBatchLoader, lookup, optionLabel, relationId, valueAt } from './shared'
import { formatTime, TimeCell } from './TimeCell'
import { StatusCell } from './StatusCell'
import { TitleCell } from './TitleCell'
import type { TitleCellProps } from './types'
import { ToggleCell } from './ToggleCell'

// CellLink je klientsky komponent nad @payloadcms/ui; v teste stačí obyčajný odkaz/tlačidlo.
const drawer = vi.hoisted(() => ({ drawerSlug: undefined as string | undefined }))
vi.mock('@payloadcms/ui', () => ({
  Link: ({ children, href, className }: { children: ReactNode; href: string; className: string }) =>
    createElement('a', { href, className }, children),
  useConfig: () => ({ config: { routes: { admin: '/admin' } } }),
  useListDrawerContext: () => ({ drawerSlug: drawer.drawerSlug, onSelect: () => {} }),
}))

// Bunky zisťujú používateľa z hlavičiek requestu (next/headers); v teste prázdne hlavičky.
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

const html = (node: ReactNode) => renderToStaticMarkup(createElement('div', null, node))

const i18n = { language: 'sk', fallbackLanguage: 'en', t: (k: string) => k }

const categoryField = {
  name: 'category',
  type: 'select',
  options: [
    { label: 'Všetky úrovne', value: 'mix' },
    { label: { sk: 'Začiatočníci', en: 'Beginners' }, value: 'zac' },
    'deti',
  ],
}

const docs: Record<string, Record<string, Record<string, unknown>>> = {
  trainers: {
    '1': {
      id: 1,
      name: 'Ing. Ján Manažér',
      photo: { image: { mimeType: 'image/jpeg', url: '/m/t.jpg', thumbnailURL: '/m/t-480.webp' } },
    },
    '2': { id: 2, name: 'Anna Trénerová', photo: { image: null } },
  },
  trainings: { '5': { id: 5, category: 'zac' } },
  'schedule-slots': { '9': { id: 9, training: 5 } },
  posts: {
    '5': {
      id: 5,
      cover: { image: { mimeType: 'image/jpeg', url: '/m/c.jpg', thumbnailURL: '/m/c-480.webp' } },
    },
  },
}

const user = { id: 'u1', collection: 'users' }

const fakePayload = () => {
  const find = vi.fn(
    async ({ collection, where }: { collection: string; where: { id: { in: unknown[] } } }) => ({
      docs: where.id.in.map((id) => docs[collection]?.[String(id)]).filter(Boolean),
    }),
  )
  const payload = {
    find,
    auth: async () => ({ user }),
    collections: {
      trainers: {
        config: { slug: 'trainers', admin: { useAsTitle: 'name' }, flattenedFields: [] },
      },
      trainings: { config: { slug: 'trainings', admin: {}, flattenedFields: [categoryField] } },
    },
  } as unknown as Payload
  return { payload, find }
}

const slotsConfig = {
  slug: 'schedule-slots',
  flattenedFields: [
    { name: 'training', type: 'relationship', relationTo: 'trainings' },
    { name: 'trainer', type: 'relationship', relationTo: 'trainers' },
  ],
}

type CellProps = DefaultServerCellComponentProps & Record<string, unknown>
const props = (over: Record<string, unknown>): CellProps =>
  ({
    cellData: undefined,
    collectionSlug: 'schedule-slots',
    collectionConfig: slotsConfig,
    field: { name: 'x', type: 'text' },
    i18n,
    payload: fakePayload().payload,
    rowData: { id: 9 },
    ...over,
  }) as unknown as CellProps

describe('pomocníci configu', () => {
  it('skladajú cestu do rsc exportu kitu a clientProps', () => {
    expect(pillCell({ colors: { mix: 'green' } })).toEqual({
      path: '@gym-cms/admin-kit/rsc#PillCell',
      clientProps: { colors: { mix: 'green' } },
    })
    expect(personCell({ imagePath: 'photo.image' })).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#PersonCell',
    })
    expect(timeCell()).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#TimeCell',
      clientProps: {},
    })
    expect(toggleCell()).toMatchObject({ path: '@gym-cms/admin-kit/rsc#ToggleCell' })
  })
})

describe('shared', () => {
  it('translate: text, preklady podľa jazyka, funkcia', () => {
    expect(translate('Deň', i18n)).toBe('Deň')
    expect(translate({ en: 'Day', sk: 'Deň' }, i18n)).toBe('Deň')
    expect(translate({ en: 'Day' }, i18n)).toBe('Day')
    expect(translate(({ t }: { t: (k: string) => string }) => t('x'), i18n)).toBe('x')
    expect(translate(false, i18n)).toBe('')
  })

  it('optionLabel: popisok z options, inak hodnota', () => {
    expect(optionLabel(categoryField, 'mix', i18n)).toBe('Všetky úrovne')
    expect(optionLabel(categoryField, 'zac', i18n)).toBe('Začiatočníci')
    expect(optionLabel(categoryField, 'deti', i18n)).toBe('deti')
    expect(optionLabel(categoryField, 'nic', i18n)).toBe('nic')
    expect(optionLabel(undefined, 'nic', i18n)).toBe('nic')
  })

  it('relationId a valueAt', () => {
    expect(relationId(3)).toBe(3)
    expect(relationId({ id: 'a' })).toBe('a')
    expect(relationId({ relationTo: 'trainers', value: { id: 4 } })).toBe(4)
    expect(relationId('')).toBeUndefined()
    expect(relationId(null)).toBeUndefined()
    expect(valueAt({ photo: { image: { url: '/a' } } }, 'photo.image.url')).toBe('/a')
    expect(valueAt({ photo: null }, 'photo.image')).toBeUndefined()
  })

  it('createBatchLoader: bunky jedného kola = jeden dotaz, rovnaké ID raz', async () => {
    const fetchMany = vi.fn(async (ids: Array<number | string>) =>
      ids.filter((id) => id !== 3).map((id) => ({ id })),
    )
    const load = createBatchLoader(fetchMany)
    const [a, b, again, missing] = await Promise.all([load(1), load(2), load(1), load(3)])
    expect(fetchMany).toHaveBeenCalledTimes(1)
    expect(fetchMany).toHaveBeenCalledWith([1, 2, 3])
    expect(a).toEqual({ id: 1 })
    expect(b).toEqual({ id: 2 })
    expect(again).toBe(a)
    expect(missing).toBeNull()
    expect(await load(2)).toBe(b)
    expect(fetchMany).toHaveBeenCalledTimes(1)
  })

  it('createBatchLoader: chyba dotazu = bunky bez dát, nie výnimka', async () => {
    const load = createBatchLoader(async () => {
      throw new Error('db')
    })
    expect(await load(1)).toBeNull()
  })

  it('lookup dočíta relationship z riadku, keď nie je medzi stĺpcami', async () => {
    const { payload, find } = fakePayload()
    const found = await lookup(
      { collectionConfig: slotsConfig as never, payload, rowData: { id: 9 } },
      'training.category',
    )
    expect(found?.value).toBe('zac')
    expect(found?.field).toBe(categoryField)
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'schedule-slots',
        where: { id: { in: [9] } },
        select: { training: true },
        overrideAccess: false,
        user,
      }),
    )
    expect(
      await lookup(
        { collectionConfig: slotsConfig as never, payload, rowData: {} },
        'nic.category',
      ),
    ).toBeNull()
  })
})

describe('PillCell', () => {
  it('ukáže popisok a farbu, neznáma farba je sivá', async () => {
    const out = html(
      await PillCell(props({ cellData: 'zac', field: categoryField, colors: { zac: 'blue' } })),
    )
    expect(out).toContain('<span class="kit-pill kit-pill--blue">Začiatočníci</span>')
    const gray = html(await PillCell(props({ cellData: 'mix', field: categoryField })))
    expect(gray).toContain('kit-pill--gray">Všetky úrovne<')
  })

  it('hasMany = viac štítkov, prázdna hodnota nič', async () => {
    const out = html(
      await PillCell(
        props({ cellData: ['mix', 'zac'], field: { ...categoryField, hasMany: true } }),
      ),
    )
    expect(out.match(/kit-pill /g)).toHaveLength(2)
    expect(await PillCell(props({ cellData: null, field: categoryField }))).toBeNull()
    expect(await PillCell(props({ cellData: [], field: categoryField }))).toBeNull()
  })

  it('from: hodnota a popisky z prepojeného dokumentu', async () => {
    const out = html(
      await PillCell(
        props({
          rowData: { id: 9, training: 5 },
          from: 'training.category',
          colors: { zac: 'blue' },
        }),
      ),
    )
    expect(out).toContain('kit-pill--blue">Začiatočníci<')
  })
})

describe('PersonCell', () => {
  const trainerField = { name: 'trainer', type: 'relationship', relationTo: 'trainers' }

  it('iniciály bez titulu na --inverse', () => {
    expect(initials('Ing. Ján Manažér')).toBe('JM')
    expect(initials('Anna Trénerová')).toBe('AT')
    expect(initials('vladimír')).toBe('V')
    expect(initials('  ')).toBe('?')
    expect(initials('jan.novak@example.com')).toBe('JN')
    expect(initials('admin@example.com')).toBe('A')
    expect(html(createElement(Avatar, { name: 'Anna Trénerová' }))).toContain(
      '<span class="kit-avatar" aria-hidden="true">AT<',
    )
  })

  it('relationship: meno z useAsTitle, fotka z imagePath (náhľad adminu)', async () => {
    const { payload, find } = fakePayload()
    const out = html(
      await PersonCell(
        props({ cellData: 1, field: trainerField, payload, imagePath: 'photo.image' }),
      ),
    )
    expect(out).toContain('src="/m/t-480.webp"')
    expect(out).toContain('alt=""')
    expect(out).toContain('<span class="kit-person__name">Ing. Ján Manažér</span>')
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'trainers',
        where: { id: { in: [1] } },
        depth: 1,
        select: { name: true, photo: true },
        overrideAccess: false,
        user,
      }),
    )
  })

  it('bez fotky iniciály, chýbajúci dokument a prázdna hodnota nič', async () => {
    const { payload } = fakePayload()
    const out = html(
      await PersonCell(
        props({ cellData: { id: 2 }, field: trainerField, payload, imagePath: 'photo.image' }),
      ),
    )
    expect(out).toContain('>AT</span>')
    expect(out).not.toContain('<img')
    expect(await PersonCell(props({ cellData: 404, field: trainerField, payload }))).toBeNull()
    expect(await PersonCell(props({ cellData: null, field: trainerField, payload }))).toBeNull()
  })

  it('meno samotného riadku v prvom stĺpci je odkaz na detail', async () => {
    const { payload } = fakePayload()
    const out = html(
      await PersonCell(
        props({
          cellData: 'Ing. Ján Manažér',
          collectionSlug: 'trainers',
          field: { name: 'name', type: 'text' },
          imagePath: 'photo.image',
          link: true,
          payload,
          rowData: { id: 1 },
        }),
      ),
    )
    expect(out).toContain('<a href="/admin/collections/trainers/1" class="kit-cell-link">')
    expect(out).toContain('src="/m/t-480.webp"')
  })

  it('v drawri výberu je namiesto odkazu tlačidlo', async () => {
    drawer.drawerSlug = 'list-drawer'
    try {
      const out = html(
        await PersonCell(
          props({
            cellData: 'Anna Trénerová',
            field: { name: 'name', type: 'text' },
            link: true,
            rowData: { id: 2 },
          }),
        ),
      )
      expect(out).toContain('<button type="button" class="kit-cell-link">')
    } finally {
      drawer.drawerSlug = undefined
    }
  })
})

describe('TimeCell', () => {
  it('text času ostane, ISO dátum → HH:MM v pásme', () => {
    expect(formatTime('17:00')).toBe('17:00')
    expect(formatTime(' 9:30 ')).toBe('9:30')
    expect(formatTime('2026-11-14T15:30:00.000Z', i18n, 'Europe/Bratislava')).toBe('16:30')
    expect(formatTime(null)).toBe('')
    expect(html(TimeCell(props({ cellData: '17:00' })))).toContain(
      '<span class="kit-time">17:00</span>',
    )
    expect(TimeCell(props({ cellData: '' }))).toBeNull()
  })
})

describe('ToggleCell', () => {
  it('zapnutý/vypnutý stav s textom pre čítačky', () => {
    expect(html(ToggleCell(props({ cellData: true })))).toContain(
      '<span class="kit-toggle kit-toggle--on" role="img" aria-label="Áno"></span>',
    )
    expect(html(ToggleCell(props({ cellData: false })))).toContain(
      'class="kit-toggle" role="img" aria-label="Nie"',
    )
    expect(html(ToggleCell(props({ cellData: null, labels: { off: 'Vypnuté' } })))).toContain(
      'aria-label="Vypnuté"',
    )
  })
})

describe('StatusCell', () => {
  it('štítok s bodkou podľa _displayStatus, inak _status; vlastné popisky', () => {
    expect(html(StatusCell(props({ cellData: 'published', rowData: { id: 1 } })))).toContain(
      '<span class="kit-status-pill kit-status-pill--ok"><span class="kit-status-pill__dot" aria-hidden="true"></span>Publikované</span>',
    )
    expect(
      html(
        StatusCell(
          props({ cellData: 'changed', rowData: { _status: 'draft', _displayStatus: 'changed' } }),
        ),
      ),
    ).toContain('kit-status-pill--info')
    expect(
      html(
        StatusCell(
          props({
            cellData: 'draft',
            rowData: { _status: 'draft' },
            labels: { draft: 'Rozpísané' },
          }),
        ),
      ),
    ).toContain(
      'kit-status-pill--warn"><span class="kit-status-pill__dot" aria-hidden="true"></span>Rozpísané',
    )
    expect(StatusCell(props({ cellData: 'archived', rowData: {} }))).toBeNull()
  })
})

describe('TitleCell', () => {
  const titleProps = (over: Record<string, unknown>) => props(over) as CellProps & TitleCellProps

  it('náhľad z uploadu riadku (dočíta hĺbku 1), titulok a odkaz na detail', async () => {
    const { payload, find } = fakePayload()
    const out = html(
      await TitleCell(
        titleProps({
          cellData: 'Bronz z majstrovstiev',
          collectionSlug: 'posts',
          rowData: { id: 5, cover: { image: 38 } },
          imagePath: 'cover.image',
          link: true,
          payload,
        }),
      ),
    )
    expect(out).toContain('href="/admin/collections/posts/5"')
    expect(out).toContain('<img class="kit-thumb" src="/m/c-480.webp"')
    expect(out).toContain('<span class="kit-title__text">Bronz z majstrovstiev</span>')
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ collection: 'posts', depth: 1 }))
  })

  it('bez obrázka šrafovaná plocha a bez dotazu', async () => {
    const { payload, find } = fakePayload()
    const out = html(
      await TitleCell(
        titleProps({
          cellData: 'Koncept',
          rowData: { id: 6, cover: { image: null } },
          imagePath: 'cover.image',
          payload,
        }),
      ),
    )
    expect(out).toContain('<span class="kit-thumb" aria-hidden="true"></span>')
    expect(find).not.toHaveBeenCalled()
  })

  it('zoznam bez stĺpca s obrázkom (select API): obrázok dočíta', async () => {
    const { payload, find } = fakePayload()
    const out = html(
      await TitleCell(
        titleProps({
          cellData: 'Bronz z majstrovstiev',
          collectionSlug: 'posts',
          rowData: { id: 5 },
          imagePath: 'cover.image',
          payload,
        }),
      ),
    )
    expect(out).toContain('<img class="kit-thumb" src="/m/c-480.webp"')
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ collection: 'posts', depth: 1 }))
  })
})
