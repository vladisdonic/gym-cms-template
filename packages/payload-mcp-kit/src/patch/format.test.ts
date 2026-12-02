import { describe, expect, it } from 'vitest'

import { AFTER_MAX, describeResult } from './format'

const long = 'x'.repeat(AFTER_MAX * 2)

describe('describeResult', () => {
  it('remove vráti celú odstránenú hodnotu ako platný JSON aj pri dlhom texte', () => {
    const removed = { id: 'b1', blockType: 'text', content: long }
    const line = describeResult({ op: 'remove', path: 'layout.b1', before: removed }, 0)
    const json = line.slice(line.indexOf(': ') + 2)
    expect(JSON.parse(json)).toEqual(removed)
  })

  it('set: hodnota pred celá, po skrátená', () => {
    const line = describeResult({ op: 'set', path: 'content', before: long, after: long }, 1)
    expect(line.startsWith(`2. set \`content\`: ${JSON.stringify(long)} → `)).toBe(true)
    expect(line).toContain('(skrátené;')
  })

  it('insert s ID a indexom, move s indexmi', () => {
    expect(
      describeResult(
        { op: 'insert', path: 'layout', after: { blockType: 'text' }, id: 'abc', index: 2 },
        0,
      ),
    ).toBe('1. insert `layout` → index 2, id `abc`: {"blockType":"text"}')
    expect(describeResult({ op: 'move', path: 'layout.abc', before: 2, after: 0 }, 0)).toBe(
      '1. move `layout.abc`: index 2 → 0',
    )
  })
})
