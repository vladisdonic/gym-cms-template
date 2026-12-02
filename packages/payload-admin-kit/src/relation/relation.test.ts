import type { RelationshipField } from 'payload'
import { describe, expect, it } from 'vitest'

import { kitRelation } from './config'
import { cardQuery, initials, relationCard, relationId, usageCounts } from './model'

const labels = { used: 'Použité na webe · {count}' }

describe('hover karta na vzťahu', () => {
  it('id vybranej hodnoty: číslo, reťazec, dokument; inak null', () => {
    expect(relationId(3)).toBe('3')
    expect(relationId('abc')).toBe('abc')
    expect(relationId({ id: 7, name: 'x' })).toBe('7')
    expect(relationId(null)).toBeNull()
    expect(relationId('')).toBeNull()
  })

  it('query načíta len polia karty', () => {
    const q = new URLSearchParams(cardQuery('name', 'photo.image', 'role'))
    expect(q.get('depth')).toBe('1')
    expect(q.get('select[name]')).toBe('true')
    expect(q.get('select[photo][image]')).toBe('true')
    expect(q.get('select[role]')).toBe('true')
  })

  it('iniciály z mena', () => {
    expect(initials('Peter Tréner')).toBe('PT')
    expect(initials('Ing. Ján Manažér')).toBe('IJ')
    expect(initials('Ranný Mix 7:00')).toBe('RM')
  })

  it('počty: zlúčené skupiny, inak súčet; 0 a 404 bez riadku', () => {
    const group = {
      total: 3,
      items: [{ kind: 'group' as const, title: 'Termíny rozvrhu', where: [], href: '#', count: 3 }],
    }
    expect(usageCounts(group, labels)).toEqual(['Termíny rozvrhu · 3'])
    expect(
      usageCounts({ total: 2, items: [{ kind: 'doc', title: 'A', where: [], href: '#' }] }, labels),
    ).toEqual(['Použité na webe · 2'])
    expect(usageCounts({ total: 0, items: [] }, labels)).toEqual([])
    expect(usageCounts(null, labels)).toEqual([])
  })

  it('dáta karty: titulok, podnadpis, fotka z uploadu hĺbky 1', () => {
    const doc = {
      id: 2,
      name: ' Peter Tréner ',
      role: 'Tréner',
      photo: {
        image: { id: 5, mimeType: 'image/jpeg', url: '/m/5.jpg', thumbnailURL: '/m/5-t.jpg' },
      },
    }
    expect(
      relationCard(doc, {
        title: 'name',
        image: 'photo.image',
        subtitle: 'role',
        href: '/admin/collections/trainers/2',
        usage: null,
        labels,
      }),
    ).toEqual({
      title: 'Peter Tréner',
      subtitle: 'Tréner',
      image: '/m/5-t.jpg',
      href: '/admin/collections/trainers/2',
      counts: [],
    })
    expect(relationCard({ id: 9 }, { title: 'name', href: '#', usage: null, labels }).title).toBe(
      '#9',
    )
  })

  it('kitRelation.hover: Field komponent, Cell ostáva; hasMany a polymorfné bez zmeny', () => {
    const field: RelationshipField = {
      name: 'trainer',
      type: 'relationship',
      relationTo: 'trainers',
      admin: { components: { Cell: 'x#Cell' } },
    }
    const out = kitRelation.hover(field, { image: 'photo.image' })
    expect(out.admin?.components).toMatchObject({
      Cell: 'x#Cell',
      Field: {
        path: '@gym-cms/admin-kit/rsc#RelationHover',
        clientProps: { kit: { image: 'photo.image', labels: { open: 'Otvoriť' } } },
      },
    })
    const many = { ...field, hasMany: true } as unknown as RelationshipField
    expect(kitRelation.hover(many)).toBe(many)
    const poly = {
      name: 'x',
      type: 'relationship',
      relationTo: ['a', 'b'],
    } as unknown as RelationshipField
    expect(kitRelation.hover(poly)).toBe(poly)
  })
})
