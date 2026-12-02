import { describeFields, DESCRIBE_LIMIT } from '../../packages/payload-mcp-kit/src/fields/describe'
import { describe, expect, it } from 'vitest'

import { pageBlocks } from '@/blocks/page'
import { Pages } from '@/collections/Pages'
import { globals } from '@/globals'

// describe_fields (spec docs/specs/2026-11-18-mcp-m4.md, kap. 10, krok 2) na skutočnom configu.

const lookup = (slug: string) => pageBlocks.find((b) => b.slug === slug)

describe('describe_fields na configu Gym Starter', () => {
  it('každý global sa zmestí do limitu (inak skrátený)', () => {
    for (const global of globals) {
      const out = describeFields(global.fields, lookup) ?? ''
      expect(out.length, global.slug).toBeLessThanOrEqual(DESCRIBE_LIMIT + 300)
    }
  })

  it('trainings-page a cenník celé, s cestami riadkov', () => {
    const trainings = globals.find((g) => g.slug === 'trainings-page')!
    const out = describeFields(trainings.fields, lookup) ?? ''
    expect(out.length).toBeLessThan(DESCRIBE_LIMIT)
    expect(out).not.toContain('vypísaná je len prvá úroveň')
    const pricing = globals.find((g) => g.slug === 'pricing')!
    expect(describeFields(pricing.fields, lookup)).toContain('tickets.<id>.price — text')
  })

  it('stránky: bloky layoutu a text bloku Markdownom', () => {
    const out = describeFields(Pages.fields, lookup) ?? ''
    expect(out).toContain('typy (blockType): pageHeader, text, ctaBand')
    expect(out).toContain('layout.<id>.content — richText')
  })
})
