import type { Block, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { lexicalText, normalize, snippet, walkTexts } from './walk'

const text = (t: string) => ({ type: 'text', text: t })
const lexical = (...paragraphs: string[][]) => ({
  root: {
    type: 'root',
    children: paragraphs.map((parts) => ({ type: 'paragraph', children: parts.map(text) })),
  },
})

const quote: Block = {
  slug: 'pullQuote',
  labels: { singular: 'Citát', plural: 'Citáty' },
  fields: [{ name: 'quote', type: 'textarea', label: 'Citát' }],
}

const fields: Field[] = [
  { name: 'title', type: 'text', label: 'Nadpis' },
  {
    type: 'tabs',
    tabs: [
      {
        name: 'routes',
        label: 'Trasy',
        fields: [{ name: 'auto', type: 'textarea', label: 'Autom' }],
      },
    ],
  },
  { name: 'body', type: 'richText', label: 'Text' },
  {
    name: 'faq',
    type: 'array',
    label: 'Otázky',
    fields: [{ name: 'answer', type: 'text', label: 'Odpoveď' }],
  },
  { name: 'layout', type: 'blocks', label: 'Obsah', blocks: [quote] },
  { name: 'count', type: 'number' },
]

const doc = {
  title: 'Ako sa k nám dostaneš',
  routes: { auto: 'Parkovanie je pri vchode zadarmo.' },
  body: lexical(['Prvý ', 'odsek'], ['Druhý']),
  faq: [{ id: 'q1', answer: 'Áno, sprchy máme.' }, { answer: '' }],
  layout: [{ id: 'b1', blockType: 'pullQuote', quote: 'Žiadne výhovorky.' }],
  count: 3,
}

describe('walkTexts', () => {
  it('všetky texty s cestou pre patch_fields a labelmi', () => {
    expect(walkTexts(fields, doc, () => undefined)).toEqual([
      { path: 'title', labels: ['Nadpis'], text: 'Ako sa k nám dostaneš' },
      {
        path: 'routes.auto',
        labels: ['Trasy', 'Autom'],
        text: 'Parkovanie je pri vchode zadarmo.',
      },
      { path: 'body', labels: ['Text'], text: 'Prvý odsek\nDruhý' },
      { path: 'faq.q1.answer', labels: ['Otázky', '1.', 'Odpoveď'], text: 'Áno, sprchy máme.' },
      {
        path: 'layout.b1.quote',
        labels: ['Obsah', '1. Citát', 'Citát'],
        text: 'Žiadne výhovorky.',
      },
    ])
  })

  it('text blokov v Lexicale', () => {
    const state = {
      root: {
        type: 'root',
        children: [
          { type: 'paragraph', children: [text('Úvod')] },
          { type: 'block', fields: { blockType: 'pullQuote', quote: 'Citát v texte' } },
        ],
      },
    }
    expect(lexicalText(state)).toBe('Úvod\npullQuote\nCitát v texte')
  })
})

describe('normalize a snippet', () => {
  it('bez diakritiky a veľkosti písmen', () => {
    expect(normalize('Žiadne VÝHOVORKY')).toBe('ziadne vyhovorky')
  })

  it('úryvok okolo nálezu s pôvodnou diakritikou', () => {
    const long = `${'a'.repeat(100)} Parkovanie je pri vchode zadarmo. ${'b'.repeat(100)}`
    const out = snippet(long, normalize('parkovánie'), 10)
    expect(out).toBe('…aaaaaaaaa Parkovanie je pri vc…')
    expect(snippet('Šťastie', 'stastie')).toBe('Šťastie')
    expect(snippet('nič', 'xyz')).toBeUndefined()
  })
})

describe('snippet pri zmene dĺžky normalizáciou', () => {
  it('rozložená diakritika a İ pred nálezom', () => {
    const decomposed = 'Z'.concat('̌', 'adne İstanbul parkovanie tu')
    expect(snippet(decomposed, normalize('parkovanie'), 3)).toBe('…ul parkovanie tu')
  })
})
