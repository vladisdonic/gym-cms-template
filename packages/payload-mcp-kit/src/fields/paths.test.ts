import type { Block, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { listRichTextPaths, resolveRichTextPath } from '../richText/paths'
import { levelFields, listPaths, resolvePath } from './paths'
import { countLossyNodes } from '../patch/markdown'

const textBlock: Block = {
  slug: 'text',
  fields: [
    { name: 'title', type: 'text' },
    { name: 'content', type: 'richText' },
  ],
}

const fields: Field[] = [
  { name: 'title', type: 'text' },
  { name: 'content', type: 'richText' },
  {
    type: 'tabs',
    tabs: [
      {
        label: 'Príbeh',
        name: 'story',
        fields: [{ type: 'row', fields: [{ name: 'lead', type: 'richText' }] }],
      },
      { label: 'Bez mena', fields: [{ name: 'note', type: 'richText' }] },
    ],
  },
  { name: 'facts', type: 'array', fields: [{ name: 'body', type: 'richText' }] },
  { name: 'layout', type: 'blocks', blocks: [], blockReferences: ['text'] },
]

const lookup = (slug: string) => (slug === 'text' ? textBlock : undefined)

const doc = () => ({
  title: 'T',
  content: { root: { children: [] } },
  story: { lead: null },
  facts: [{ id: 'f1', body: null }],
  layout: [
    { id: 'b1', blockType: 'pageHeader' },
    { id: 'b2', blockType: 'text', content: { root: {} } },
  ],
})

describe('resolveRichTextPath', () => {
  it('pole na najvyššej úrovni', () => {
    const data = doc()
    const hit = resolveRichTextPath(fields, data, 'content', lookup)
    expect(hit?.key).toBe('content')
    expect(hit?.container).toBe(data)
  })

  it('pomenovaný tab, row a nepomenovaný tab', () => {
    const data = doc()
    expect(resolveRichTextPath(fields, data, 'story.lead', lookup)?.container).toBe(data.story)
    expect(resolveRichTextPath(fields, data, 'note', lookup)?.container).toBe(data)
  })

  it('blok podľa ID aj indexu (blockReferences)', () => {
    const data = doc()
    expect(resolveRichTextPath(fields, data, 'layout.b2.content', lookup)?.container).toBe(
      data.layout[1],
    )
    expect(resolveRichTextPath(fields, data, 'layout.1.content', lookup)?.container).toBe(
      data.layout[1],
    )
    expect(resolveRichTextPath(fields, data, 'facts.f1.body', lookup)?.container).toBe(
      data.facts[0],
    )
  })

  it('zlé cesty', () => {
    const data = doc()
    expect(resolveRichTextPath(fields, data, 'title', lookup)).toBeUndefined()
    expect(resolveRichTextPath(fields, data, 'content.x', lookup)).toBeUndefined()
    expect(resolveRichTextPath(fields, data, 'layout.b1.content', lookup)).toBeUndefined()
    expect(resolveRichTextPath(fields, data, 'layout.zz.content', lookup)).toBeUndefined()
    expect(resolveRichTextPath(fields, data, 'layout', lookup)).toBeUndefined()
  })
})

describe('listRichTextPaths', () => {
  it('všetky cesty v dokumente', () => {
    expect(listRichTextPaths(fields, doc(), lookup)).toEqual([
      'content',
      'story.lead',
      'note',
      'facts.f1.body',
      'layout.b2.content',
    ])
  })
})

describe('countLossyNodes', () => {
  it('spočíta bloky, fotky, vzťahy a interné odkazy; bežné odkazy nie', () => {
    const state = {
      root: {
        type: 'root',
        children: [
          { type: 'paragraph', children: [{ type: 'inlineBlock' }] },
          { type: 'block', fields: { blockType: 'gallery' } },
          { type: 'upload', relationTo: 'media', value: 1 },
          { type: 'relationship', relationTo: 'posts', value: 2 },
          {
            type: 'paragraph',
            children: [
              {
                type: 'link',
                fields: { linkType: 'internal', doc: { relationTo: 'posts', value: 3 } },
              },
              { type: 'link', fields: { linkType: 'custom', url: 'https://example.com' } },
            ],
          },
        ],
      },
    }
    expect(countLossyNodes(state)).toBe(5)
    expect(countLossyNodes(null)).toBe(0)
  })
})

describe('resolvePath', () => {
  it('textové pole, skupina v pomenovanom tabe a nepomenovaný tab', () => {
    const data = doc()
    expect(resolvePath(fields, data, 'title', lookup)).toMatchObject({ key: 'title' })
    const lead = resolvePath(fields, data, 'story.lead', lookup)
    expect(lead?.container).toBe(data.story)
    expect(lead?.field.type).toBe('richText')
  })

  it('položka poľa a blok: zoznam, index a definícia bloku', () => {
    const data = doc()
    const row = resolvePath(fields, data, 'facts.f1', lookup)
    expect(row?.item?.index).toBe(0)
    expect(row?.item?.items).toBe(data.facts)
    expect(row?.field.type).toBe('array')
    const block = resolvePath(fields, data, 'layout.b2', lookup)
    expect(block?.item?.index).toBe(1)
    expect(block?.item?.block?.slug).toBe('text')
    expect(resolvePath(fields, data, 'layout.1', lookup)?.item?.index).toBe(1)
  })

  it('celé pole bez položky', () => {
    const data = doc()
    const hit = resolvePath(fields, data, 'layout', lookup)
    expect(hit?.item).toBeUndefined()
    expect(hit?.container).toBe(data)
  })

  it('pole vnútri bloku', () => {
    const data = doc()
    const hit = resolvePath(fields, data, 'layout.b2.title', lookup)
    expect(hit?.container).toBe(data.layout[1])
    expect(hit?.key).toBe('title')
  })

  it('neznámy blok, chýbajúca položka, cesta za koncovým poľom', () => {
    const data = doc()
    expect(resolvePath(fields, data, 'layout.b1', lookup)).toBeUndefined()
    expect(resolvePath(fields, data, 'facts.zz', lookup)).toBeUndefined()
    expect(resolvePath(fields, data, 'title.x', lookup)).toBeUndefined()
  })
})

describe('levelFields', () => {
  it('nepomenovaná skupina a ui pole', () => {
    const out = levelFields([
      { type: 'group', fields: [{ name: 'a', type: 'text' }] } as unknown as Field,
      { name: 'u', type: 'ui', admin: { components: {} } } as unknown as Field,
    ])
    expect(out.map((f) => f.name)).toEqual(['a'])
  })
})

describe('listPaths', () => {
  it('cesty podľa podmienky aj vo vnútri položiek', () => {
    expect(listPaths(fields, doc(), lookup, (f) => f.type === 'text')).toEqual([
      'title',
      'layout.b2.title',
    ])
  })
})
