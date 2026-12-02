import type { Block, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { DESCRIBE_LIMIT, describeFields } from './describe'

const textBlock: Block = {
  slug: 'text',
  labels: { singular: 'Text', plural: 'Texty' },
  fields: [
    { name: 'title', type: 'text', label: 'Nadpis' },
    { name: 'content', type: 'richText', required: true },
  ],
}

const fields: Field[] = [
  { name: 'title', type: 'text', label: 'Názov', required: true },
  {
    type: 'tabs',
    tabs: [
      {
        label: 'Príbeh',
        name: 'story',
        fields: [{ name: 'lead', type: 'richText', admin: { description: 'Úvod príbehu.' } }],
      },
      { label: 'Bez mena', fields: [{ name: 'note', type: 'textarea' }] },
    ],
  },
  {
    name: 'tickets',
    type: 'array',
    label: 'Vstupenky',
    maxRows: 6,
    fields: [
      { name: 'price', type: 'text', label: 'Cena', required: true },
      {
        name: 'kind',
        type: 'select',
        options: [{ label: 'Mesačná', value: 'month' }, 'day'],
      },
    ],
  },
  { name: 'cover', type: 'upload', relationTo: 'media' },
  { name: 'secret', type: 'text', admin: { hidden: true } },
  { name: 'layout', type: 'blocks', blocks: [], blockReferences: ['text'] },
]

const lookup = (slug: string) => (slug === 'text' ? textBlock : undefined)

describe('describeFields', () => {
  it('celý strom: taby, pole, výber, upload, bloky a richText', () => {
    const out = describeFields(fields, lookup) ?? ''
    expect(out).toContain('title — text „Názov“, povinné')
    expect(out).toContain('story.lead — richText, Markdown')
    expect(out).toContain('Úvod príbehu.')
    expect(out).toContain('note — textarea')
    expect(out).toContain('tickets — array „Vstupenky“, max 6; riadok: tickets.<id>')
    expect(out).toContain('tickets.<id>.price — text „Cena“, povinné')
    expect(out).toContain('možnosti: month „Mesačná“, day')
    expect(out).toContain('cover — upload, ID z media')
    expect(out).toContain('layout — blocks; blok: layout.<id>, typy (blockType): text')
    expect(out).toContain('[blockType: text] „Text“')
    expect(out).toContain('layout.<id>.content — richText, povinné, Markdown')
    expect(out).not.toContain('secret')
  })

  it('podstrom: pole, riadok aj typ bloku', () => {
    expect(describeFields(fields, lookup, 'tickets')).toMatch(/^tickets — array/)
    expect(describeFields(fields, lookup, 'tickets.abc.price')).toBe(
      'tickets.<id>.price — text „Cena“, povinné',
    )
    expect(describeFields(fields, lookup, 'tickets.0')).toMatch(/^tickets\.<id>\.price/)
    const block = describeFields(fields, lookup, 'layout.text') ?? ''
    expect(block).toMatch(/^\[blockType: text\]/)
    expect(block).toContain('layout.<id>.title')
    expect(describeFields(fields, lookup, 'layout.nope')).toBeUndefined()
    expect(describeFields(fields, lookup, 'nope')).toBeUndefined()
  })

  it('dlhý strom sa skráti na prvú úroveň s výzvou na path', () => {
    const many: Field[] = Array.from({ length: 40 }, (_, i) => ({
      name: `group${i}`,
      type: 'group',
      fields: Array.from({ length: 10 }, (_, j) => ({
        name: `field${j}`,
        type: 'text',
        label: 'Dlhý popis poľa na skúšku',
      })),
    }))
    const out = describeFields(many, lookup) ?? ''
    expect(out.length).toBeLessThanOrEqual(DESCRIBE_LIMIT + 300)
    expect(out).toContain('group0 — group')
    expect(out).not.toContain('group0.field0')
    expect(out).toContain('describe_fields s `path`')
  })
})
