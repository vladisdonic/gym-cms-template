import type { Block, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { publishBlocked, saveMode } from '../save'
import { applyOps, type Op, type RichTextConverter } from './ops'

const textBlock: Block = {
  slug: 'text',
  fields: [
    { name: 'title', type: 'text' },
    { name: 'content', type: 'richText', required: true },
  ],
}
const ctaBlock: Block = {
  slug: 'ctaBand',
  fields: [
    { name: 'title', type: 'text' },
    {
      name: 'buttons',
      type: 'array',
      fields: [
        { name: 'label', type: 'text' },
        { name: 'note', type: 'richText' },
      ],
    },
  ],
}
const lookup = (slug: string) => [textBlock, ctaBlock].find((b) => b.slug === slug)

const fields: Field[] = [
  { name: 'title', type: 'text' },
  {
    type: 'tabs',
    tabs: [{ name: 'story', label: 'Príbeh', fields: [{ name: 'lead', type: 'richText' }] }],
  },
  {
    name: 'tickets',
    type: 'array',
    fields: [
      { name: 'title', type: 'text' },
      { name: 'price', type: 'text' },
    ],
  },
  { name: 'layout', type: 'blocks', blocks: [], blockReferences: ['text', 'ctaBand'] },
]

/** Lexical nahradený `{ md, blocks }`: dá sa porovnať a spočítať „bloky“. */
const convert: RichTextConverter = {
  toLexical: (_field, markdown) => ({ md: markdown, blocks: 0 }),
  toMarkdown: (_field, value) => (value as { md: string }).md,
  countBlocks: (value) => (value as { blocks?: number } | null)?.blocks ?? 0,
}

const doc = () => ({
  title: 'Cenník',
  story: { lead: { md: 'Úvod', blocks: 0 } },
  tickets: [
    { id: 't1', title: 'Prvý tréning', price: '0 €' },
    { id: 't2', title: 'Mesačná', price: '39 €' },
    { id: 't3', title: 'Desaťvstupová', price: '80 €' },
  ],
  layout: [
    { id: 'b1', blockType: 'text', title: 'A', content: { md: 'a', blocks: 2 } },
    { id: 'b2', blockType: 'ctaBand', title: 'B', buttons: [{ id: 'c1', label: 'Ísť' }] },
  ],
})

const run = (ops: Op[], data = doc()) => applyOps(fields, data, ops, lookup, convert)

describe('applyOps', () => {
  it('set podľa ID aj indexu, ostatné riadky nezmenené, pred/po', () => {
    const out = run([
      { op: 'set', path: 'tickets.t2.price', value: '45 €' },
      { op: 'set', path: 'tickets.2.title', value: '10 vstupov' },
    ])
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.doc.tickets).toEqual([
      { id: 't1', title: 'Prvý tréning', price: '0 €' },
      { id: 't2', title: 'Mesačná', price: '45 €' },
      { id: 't3', title: '10 vstupov', price: '80 €' },
    ])
    expect(out.results[0]).toMatchObject({ before: '39 €', after: '45 €' })
    expect(out.touched).toEqual(['tickets'])
  })

  it('pôvodný dokument sa nemení', () => {
    const data = doc()
    run([{ op: 'set', path: 'title', value: 'X' }], data)
    expect(data.title).toBe('Cenník')
  })

  it('chyba v 2. operácii = nič sa nezmení, vráti index a nápovedu', () => {
    const data = doc()
    const out = run(
      [
        { op: 'set', path: 'title', value: 'Nový' },
        { op: 'set', path: 'tickets.zz.price', value: '1 €' },
      ],
      data,
    )
    expect(out).toMatchObject({ ok: false, index: 1 })
    if (out.ok) return
    expect(out.error).toContain('riadok „tickets.zz“ neexistuje')
    expect(out.error).toContain('tickets.t1')
    expect(data.title).toBe('Cenník')
  })

  it('neznáme pole: nápoveda s poľami úrovne', () => {
    const out = run([{ op: 'set', path: 'layout.b1.nope', value: 1 }])
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.error).toContain('layout.b1.title')
    expect(out.error).toContain('layout.b1.content')
  })

  it('insert bloku `text` s Markdownom, nové ID, ďalšia operácia ho adresuje', () => {
    const first = run([
      { op: 'insert', path: 'layout', value: { blockType: 'text', content: '## Kemp' }, index: 1 },
    ])
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const inserted = first.results[0]
    expect(inserted.index).toBe(1)
    expect(inserted.id).toMatch(/^[0-9a-f]{24}$/)
    const layout = first.doc.layout as Array<Record<string, unknown>>
    expect(layout[1]).toEqual({
      id: inserted.id,
      blockType: 'text',
      content: { md: '## Kemp', blocks: 0 },
    })
    expect(inserted.after).toMatchObject({ content: '## Kemp' })

    const next = applyOps(
      fields,
      first.doc,
      [{ op: 'set_markdown', path: `layout.${inserted.id}.content`, markdown: 'Iný' }],
      lookup,
      convert,
    )
    expect(next.ok).toBe(true)
  })

  it('Markdown v richText poli vnoreného riadku pri insert', () => {
    const out = run([
      { op: 'insert', path: 'layout.b2.buttons', value: { label: 'Volať', note: '**tel**' } },
    ])
    expect(out.ok).toBe(true)
    if (!out.ok) return
    const buttons = (out.doc.layout as Array<{ buttons?: Array<Record<string, unknown>> }>)[1]
      .buttons
    expect(buttons?.[1]).toMatchObject({ label: 'Volať', note: { md: '**tel**', blocks: 0 } })
  })

  it('insert bloku bez platného blockType vypíše typy', () => {
    const out = run([{ op: 'insert', path: 'layout', value: { blockType: 'hero' } }])
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.error).toContain('text, ctaBand')
  })

  it('set celého riadku zachová ID; set bloku zachová blockType', () => {
    const out = run([
      { op: 'set', path: 'tickets.t1', value: { title: 'Zadarmo', price: '0 €' } },
      { op: 'set', path: 'layout.b1', value: { title: 'Nový', content: 'text' }, force: true },
    ])
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect((out.doc.tickets as unknown[])[0]).toEqual({ id: 't1', title: 'Zadarmo', price: '0 €' })
    expect((out.doc.layout as unknown[])[0]).toMatchObject({ id: 'b1', blockType: 'text' })
  })

  it('move a remove; remove vráti odstránenú hodnotu s Markdownom', () => {
    const out = run([
      { op: 'move', path: 'layout.b2', to: 0 },
      { op: 'remove', path: 'layout.b1' },
    ])
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect((out.doc.layout as Array<{ id: string }>).map((b) => b.id)).toEqual(['b2'])
    expect(out.results[0]).toMatchObject({ before: 1, after: 0 })
    // Text s blokmi ostane Lexical JSON, aby ho insert vrátil celý.
    expect(out.results[1].before).toEqual({
      id: 'b1',
      blockType: 'text',
      title: 'A',
      content: { md: 'a', blocks: 2 },
    })
  })

  it('richText v pomenovanom tabe cez set_markdown a reťazec v set', () => {
    const out = run([
      { op: 'set_markdown', path: 'story.lead', markdown: 'Nový úvod' },
      { op: 'set', path: 'title', value: 'T' },
    ])
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.doc.story).toEqual({ lead: { md: 'Nový úvod', blocks: 0 } })
    expect(out.results[0]).toMatchObject({ before: 'Úvod', after: 'Nový úvod' })
    expect(out.touched).toEqual(['story', 'title'])
  })

  it('zápis, ktorý by odstránil bloky z textu, len s force', () => {
    const lost = run([{ op: 'set', path: 'layout.b1.content', value: 'bez blokov' }])
    expect(lost.ok).toBe(false)
    const forced = run([
      { op: 'set_markdown', path: 'layout.b1.content', markdown: 'bez blokov', force: true },
    ])
    expect(forced.ok).toBe(true)
  })

  it('nesprávne použitie operácií', () => {
    expect(run([{ op: 'insert', path: 'tickets.t1', value: {} }]).ok).toBe(false)
    expect(run([{ op: 'remove', path: 'tickets' }]).ok).toBe(false)
    expect(run([{ op: 'move', path: 'tickets.t1', to: 3 }]).ok).toBe(false)
    expect(run([{ op: 'insert', path: 'tickets', value: {}, index: 9 }]).ok).toBe(false)
    expect(run([{ op: 'set_markdown', path: 'title', markdown: 'x' }]).ok).toBe(false)
  })
})

describe('saveMode (pravidlo konceptov)', () => {
  it('bez konceptov vždy rovno, bez _status', () => {
    expect(saveMode({ drafts: false, status: undefined })).toEqual({ draft: false })
    expect(saveMode({ drafts: false, status: undefined, draft: true })).toEqual({
      draft: false,
    })
  })

  it('nepublikovaný dokument → koncept', () => {
    expect(saveMode({ drafts: true, status: 'draft' })).toEqual({
      draft: true,
      status: 'draft',
    })
  })

  it('publikovaný s čakajúcim konceptom (posledná verzia = koncept) → koncept', () => {
    expect(saveMode({ drafts: true, status: 'draft' }).draft).toBe(true)
  })

  it('publikovaný bez konceptu → na web s _status published', () => {
    expect(saveMode({ drafts: true, status: 'published' })).toEqual({
      draft: false,
      status: 'published',
    })
  })

  it('draft: false publikuje vždy s _status published, draft: true vždy koncept', () => {
    expect(saveMode({ drafts: true, status: 'draft', draft: false })).toEqual({
      draft: false,
      status: 'published',
    })
    expect(saveMode({ drafts: true, status: 'published', draft: true }).draft).toBe(true)
  })
})

describe('applyOps — set celého bloku', () => {
  it('bez blockType prevedie Markdown podľa pôvodného typu bloku', () => {
    const out = run([
      {
        op: 'set',
        path: 'layout.b1',
        value: { title: 'Nový', content: '## Kemp' },
        force: true,
      },
    ])
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect((out.doc.layout as unknown[])[0]).toEqual({
      id: 'b1',
      blockType: 'text',
      title: 'Nový',
      content: { md: '## Kemp', blocks: 0 },
    })
  })

  it('nahradenie bloku, ktoré stratí prvky z textu, len s force', () => {
    const out = run([{ op: 'set', path: 'layout.b1', value: { title: 'X', content: 'bez' } }])
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.error).toContain('force: true')
  })
})

describe('publishBlocked (PR #31)', () => {
  const loaded = (drafts: boolean, status: unknown) =>
    ({ kind: 'collection', slug: 'posts', fields: [], drafts, doc: { _status: status } }) as never

  it('blokuje publikovanie nepublikovaného konceptu bez publishDraft', () => {
    const mode = saveMode({ drafts: true, status: 'draft', draft: false })
    expect(publishBlocked(loaded(true, 'draft'), mode, undefined)).toContain('publishDraft')
    expect(publishBlocked(loaded(true, 'draft'), mode, true)).toBeUndefined()
  })

  it('neblokuje koncept, publikovaný bez konceptu ani kolekciu bez konceptov', () => {
    expect(
      publishBlocked(loaded(true, 'draft'), saveMode({ drafts: true, status: 'draft' }), undefined),
    ).toBeUndefined()
    expect(
      publishBlocked(
        loaded(true, 'published'),
        saveMode({ drafts: true, status: 'published', draft: false }),
        undefined,
      ),
    ).toBeUndefined()
    expect(
      publishBlocked(
        loaded(false, undefined),
        saveMode({ drafts: false, status: undefined }),
        undefined,
      ),
    ).toBeUndefined()
  })
})
