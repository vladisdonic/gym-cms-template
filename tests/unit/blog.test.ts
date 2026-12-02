import { describe, expect, it } from 'vitest'

import { POST_CATEGORIES } from '@/collections/Posts'
import { BLOG, POST_CATEGORY_LABELS } from '@/lib/copy'
import { formatDate, formatDateLong, formatMonthYear, postDateLabel } from '@/lib/format'
import {
  countWords,
  lexicalText,
  readingMinutes,
  readingTime,
  WORDS_PER_MINUTE,
} from '@/lib/readingTime'
import { block, heading, paragraph, root } from '../../scripts/seed/lexical'

describe('format', () => {
  it('dátum v tvare „03. 10. 2026“ v Europe/Bratislava', () => {
    expect(formatDate('2026-10-03T12:00:00.000+02:00')).toBe('03. 10. 2026')
    // polnoc v Bratislave je v UTC ešte predchádzajúci deň
    expect(formatDate('2026-10-02T22:30:00.000Z')).toBe('03. 10. 2026')
    expect(formatDate('2026-03-01T23:30:00.000Z')).toBe('02. 03. 2026')
    expect(formatDate(new Date('2026-12-31T23:30:00.000Z'))).toBe('01. 01. 2027')
  })

  it('dlhý dátum „Sobota 03. 10. 2026“', () => {
    expect(formatDateLong('2026-10-03T12:00:00.000+02:00')).toBe('Sobota 03. 10. 2026')
    expect(formatDateLong('2026-10-04T21:59:00.000Z')).toBe('Nedeľa 04. 10. 2026')
    expect(formatDateLong('2026-10-04T22:00:00.000Z')).toBe('Pondelok 05. 10. 2026')
  })

  it('mesiac a rok „09/2015“', () => {
    expect(formatMonthYear('2015-09-01T10:00:00.000Z')).toBe('09/2015')
  })

  it('dateLabel má prednosť pred dátumom, prázdny = dátum', () => {
    const publishedAt = '2026-09-15T12:00:00.000+02:00'
    expect(postDateLabel({ publishedAt, dateLabel: 'Každý mesiac' })).toBe('Každý mesiac')
    expect(postDateLabel({ publishedAt, dateLabel: '  ' })).toBe('15. 09. 2026')
    expect(postDateLabel({ publishedAt, dateLabel: null })).toBe('15. 09. 2026')
    expect(postDateLabel({ publishedAt })).toBe('15. 09. 2026')
  })
})

const words = (n: number) => Array.from({ length: n }, (_, i) => `slovo${i}`).join(' ')

describe('readingTime', () => {
  it('text z Lexical: odseky, nadpisy aj čitateľné polia blokov', () => {
    const content = root(
      paragraph('Sobotný večer v Třinci.'),
      heading('Pred zápasom'),
      block('q', 'pullQuote', { quote: '„Citát trénera.“', cite: '— Tréner' }),
      block('g', 'gallery', { items: [{ id: 'g1', photo: { image: 1, caption: 'Obr. 02' } }] }),
      block('r', 'results', { rows: [{ id: 'r1', fighter: 'Meno', result: 'Výhra' }] }),
    )
    const text = lexicalText(content)
    expect(text).toContain('Sobotný večer v Třinci.')
    expect(text).toContain('Pred zápasom')
    expect(text).toContain('„Citát trénera.“')
    expect(text).toContain('Obr. 02')
    expect(text).toContain('Výhra')
    expect(text).not.toContain('pullQuote') // blockType ani id nie sú text
    expect(lexicalText(null)).toBe('')
  })

  it('slová: biele znaky, samotná pomlčka sa nepočíta', () => {
    expect(countWords('  Od šatne — až po ring.  ')).toBe(5)
    expect(countWords('')).toBe(0)
    expect(countWords('−71 kg')).toBe(2)
  })

  it('200 slov za minútu, nahor, minimum 1; perex sa počíta', () => {
    expect(WORDS_PER_MINUTE).toBe(200)
    expect(readingMinutes({ content: root(paragraph(words(200))) })).toBe(1)
    expect(readingMinutes({ content: root(paragraph(words(201))) })).toBe(2)
    expect(readingMinutes({ content: root(paragraph(words(790))) })).toBe(4)
    expect(readingMinutes({ content: null })).toBe(1)
    expect(readingMinutes({ lead: words(150), content: root(paragraph(words(100))) })).toBe(2)
    // lead má prednosť pred perexom (rovnaký text by sa nemal počítať dvakrát)
    expect(readingMinutes({ lead: words(10), excerpt: words(500) })).toBe(1)
    expect(readingMinutes({ excerpt: words(500) })).toBe(3)
  })

  it('override z CMS má prednosť; 0 alebo prázdny = výpočet', () => {
    const content = root(paragraph(words(900)))
    expect(readingMinutes({ content, readingTimeOverride: 4 })).toBe(4)
    expect(readingMinutes({ content, readingTimeOverride: null })).toBe(5)
    expect(readingMinutes({ content, readingTimeOverride: 0 })).toBe(5)
  })

  it('„4 min čítania“', () => {
    expect(readingTime({ readingTimeOverride: 4 })).toBe('4 min čítania')
    expect(BLOG.readingTime(2)).toBe('2 min čítania')
  })
})

describe('kategórie blogu', () => {
  it('copy.ts má rovnaké kategórie a labely ako kolekcia posts', () => {
    expect(Object.entries(POST_CATEGORY_LABELS)).toEqual(
      POST_CATEGORIES.map((c) => [c.value, c.label]),
    )
  })
})
