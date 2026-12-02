import type { DefaultServerCellComponentProps } from 'payload'
import { describe, expect, it } from 'vitest'

import { checkAllowlist, parsePatchBody, patchMode } from '../../list/patch'
import { editableCellFields } from '../../list/peekFields'
import { announceDraft, canUpdateField, dayOf, dayToISO, formatDay } from './model'
import { editTarget } from './target'

describe('canUpdateField (tvar z /api/access po sanitizePermissions)', () => {
  it('kolekcia alebo polia skrátené na true, pole s update', () => {
    expect(canUpdateField(true, 'active')).toBe(true)
    expect(canUpdateField({ update: true, fields: true }, 'active')).toBe(true)
    expect(canUpdateField({ update: true, fields: { active: true } }, 'active')).toBe(true)
    expect(canUpdateField({ update: true, fields: { active: { update: true } } }, 'active')).toBe(
      true,
    )
    // update s podmienkou (editor mení len seba) — rozhodne server
    expect(
      canUpdateField(
        { update: { permission: true }, fields: { name: { read: true, update: true } } },
        'name',
      ),
    ).toBe(true)
  })

  it('zamietnuté hodnoty Payload maže: chýba update, pole alebo jeho update', () => {
    expect(canUpdateField(undefined, 'active')).toBe(false)
    expect(canUpdateField({ fields: true }, 'active')).toBe(false)
    expect(canUpdateField({ update: true, fields: { other: true } }, 'active')).toBe(false)
    expect(canUpdateField({ update: true, fields: { active: { read: true } } }, 'active')).toBe(
      false,
    )
    expect(canUpdateField({ update: true }, 'active')).toBe(false)
  })
})

describe('dátumy v bunke', () => {
  it('deň v pásme: polnoc v Bratislave (22:00 UTC v lete) je ten istý deň', () => {
    expect(dayOf('2026-08-31T22:00:00.000Z', 'Europe/Bratislava')).toBe('2026-09-01')
    expect(dayOf('2026-08-31T22:00:00.000Z', 'UTC')).toBe('2026-08-31')
    expect(dayOf('2026-10-03', 'Europe/Bratislava')).toBe('2026-10-03')
    expect(dayOf('nie', 'UTC')).toBeUndefined()
    expect(dayOf(null)).toBeUndefined()
  })

  it('zápis ako formulár Payloadu (12:00 UTC), aj pri zmene letného času', () => {
    expect(dayToISO('2026-10-25')).toBe('2026-10-25T12:00:00.000Z')
    expect(dayToISO('2026-03-29')).toBe('2026-03-29T12:00:00.000Z')
    expect(dayOf(dayToISO('2026-10-25'), 'Europe/Bratislava')).toBe('2026-10-25')
    expect(dayOf(dayToISO('2026-03-29'), 'Europe/Bratislava')).toBe('2026-03-29')
  })

  it('neplatný alebo rozpísaný dátum sa nezapíše', () => {
    expect(dayToISO('2027-02-30')).toBeUndefined()
    expect(dayToISO('0002-10-03')).toBeUndefined()
    expect(dayToISO('')).toBeUndefined()
  })

  it('formát „3. 10. 2026“', () => {
    expect(formatDay('2026-10-03T10:00:00.000Z', 'Europe/Bratislava')).toBe('3. 10. 2026')
    expect(formatDay(undefined)).toBe('')
  })
})

describe('hláška „Uložené do konceptu“', () => {
  it('len keď server zmenu nezverejnil a dokument už na webe je', () => {
    expect(announceDraft('draft', 'changed')).toBe(true)
    expect(announceDraft('draft', 'published')).toBe(true)
    expect(announceDraft('draft', 'draft')).toBe(false)
    expect(announceDraft('published', 'published')).toBe(false)
    expect(announceDraft('saved', undefined)).toBe(false)
  })
})

describe('endpoint kit/patch', () => {
  it('režim podľa najnovšej verzie: publikovaná → web, inak koncept', () => {
    expect(patchMode('published')).toBe('published')
    expect(patchMode('draft')).toBe('draft')
    expect(patchMode(undefined)).toBe('draft')
  })

  it('telo: stav a systémové polia sa vyhodia, id sa zjednotia', () => {
    expect(
      parsePatchBody({
        collection: 'posts',
        ids: [1, 1, '2'],
        data: { featured: true, _status: 'published', updatedAt: 'x' },
      }),
    ).toEqual({ collection: 'posts', ids: [1, '2'], data: { featured: true } })
  })

  it('neplatné telo → text chyby', () => {
    expect(typeof parsePatchBody(null)).toBe('string')
    expect(typeof parsePatchBody({ collection: 'posts', ids: [], data: { a: 1 } })).toBe('string')
    expect(typeof parsePatchBody({ collection: 'posts', ids: [1], data: { _status: 'x' } })).toBe(
      'string',
    )
    expect(
      typeof parsePatchBody({
        collection: 'posts',
        ids: Array.from({ length: 101 }, (_, i) => i + 1),
        data: { a: 1 },
      }),
    ).toBe('string')
  })
})

describe('editTarget', () => {
  const props = (over: Partial<DefaultServerCellComponentProps> = {}) =>
    ({
      collectionSlug: 'fighters',
      field: { name: 'active', type: 'checkbox', label: 'Zobraziť na webe', required: false },
      rowData: { id: 7, _status: 'published' },
      cellData: true,
      i18n: { language: 'sk' },
      ...over,
    }) as unknown as DefaultServerCellComponentProps

  it('cieľ úpravy s popisom poľa a stavom riadku', () => {
    expect(editTarget(props(), true)).toEqual({
      collection: 'fighters',
      id: 7,
      field: 'active',
      status: 'published',
      label: 'Zobraziť na webe',
      required: false,
    })
  })

  it('vypnuté, prvý stĺpec, kôš alebo riadok bez id → len zobrazenie', () => {
    expect(editTarget(props(), false)).toBeNull()
    expect(editTarget(props({ link: true }), true)).toBeNull()
    expect(editTarget(props({ viewType: 'trash' }), true)).toBeNull()
    expect(editTarget(props({ rowData: {} }), true)).toBeNull()
  })
})

describe('allowlist endpointu kit/patch', () => {
  const allowlist = { posts: ['featured', 'category'] }
  const body = (collection: string, data: Record<string, unknown>) => ({
    collection,
    ids: [1],
    data,
  })

  it('povolená kolekcia a polia prejdú', () => {
    expect(checkAllowlist(allowlist, body('posts', { featured: true }))).toBeNull()
  })

  it('iná kolekcia 403, iné pole 400', () => {
    expect(checkAllowlist(allowlist, body('users', { role: 'admin' }))).toMatchObject({
      status: 403,
    })
    expect(checkAllowlist(allowlist, body('posts', { featured: true, title: 'x' }))).toMatchObject({
      status: 400,
      error: expect.stringContaining('title'),
    })
  })

  it('polia z buniek editable cez riadky a nepomenované záložky', () => {
    const editable = { components: { Cell: { path: 'x', clientProps: { editable: true } } } }
    expect(
      editableCellFields([
        { name: 'featured', type: 'checkbox', admin: editable },
        { name: 'title', type: 'text' },
        { type: 'row', fields: [{ name: 'validFrom', type: 'date', admin: editable }] },
        {
          type: 'tabs',
          tabs: [{ label: 'A', fields: [{ name: 'tag', type: 'text', admin: editable }] }],
        },
      ] as never),
    ).toEqual(['featured', 'validFrom', 'tag'])
  })
})
