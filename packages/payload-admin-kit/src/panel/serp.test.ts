import { describe, expect, it } from 'vitest'

import {
  applyTitleTemplate,
  clip,
  serpCrumbs,
  serpDescription,
  serpTitle,
  serpVerdict,
  sourcePaths,
  sourceValue,
  verdictCount,
} from './serp'

describe('náhľad v Googli', () => {
  it('šablóna titulku ako web: %s, bez %s pripojí za titulok', () => {
    expect(applyTitleTemplate('%s — Gym Starter', 'Tréningy')).toBe('Tréningy — Gym Starter')
    expect(applyTitleTemplate('| Gym Starter', 'Tréningy')).toBe('Tréningy | Gym Starter')
    expect(applyTitleTemplate(null, 'Tréningy')).toBe('Tréningy')
  })

  it('titulok: vlastný → názov → predvolený; medzery zlúčené', () => {
    const t = (custom: unknown, names: unknown[]) =>
      serpTitle({ custom, names, defaultTitle: 'Gym Starter', template: '%s · GG' })
    expect(t('  Vlastný   titulok ', ['Článok'])).toBe('Vlastný titulok · GG')
    expect(t('', [null, 'Článok'])).toBe('Článok · GG')
    expect(t(null, [])).toBe('Gym Starter · GG')
  })

  it('popis: vlastný → zálohy → predvolený; zástupné miesta preskočí', () => {
    const isPlaceholder = (s: string) => /\[[^\]]*doplní[^\]]*\]/.test(s)
    const d = (custom: unknown, fallbacks: unknown[]) =>
      serpDescription({ custom, fallbacks, siteDefault: 'Predvolený popis.', isPlaceholder })
    expect(d('Vlastný.', ['Perex.'])).toBe('Vlastný.')
    expect(d('[Popis doplní klub]', ['Perex.'])).toBe('Perex.')
    expect(d(null, ['[Perex doplní klub]'])).toBe('Predvolený popis.')
    expect(serpDescription({ custom: null, fallbacks: [] })).toBe('')
  })

  it('zdroj s podmienkou: hodnota len ak platí (hlavička stránky ako prvý blok)', () => {
    const data: Record<string, unknown> = {
      'layout.0.blockType': 'pageHeader',
      'layout.0.title': 'Nadpis hlavičky',
    }
    const get = (p: string) => data[p]
    const header = {
      path: 'layout.0.title',
      when: { path: 'layout.0.blockType', equals: 'pageHeader' },
    }
    expect(sourceValue(get, header)).toBe('Nadpis hlavičky')
    expect(
      sourceValue((p) => (p === 'layout.0.blockType' ? 'text' : get(p)), header),
    ).toBeUndefined()
    expect(sourcePaths(['title', header])).toEqual([
      'title',
      'layout.0.title',
      'layout.0.blockType',
    ])
  })

  it('adresa ako v Googli', () => {
    expect(serpCrumbs('https://example.com/', 'blog/', 'bronz-v-parizi')).toBe(
      'example.com › blog › bronz-v-parizi',
    )
    expect(serpCrumbs('example.com', '', 'leto')).toBe('example.com › leto')
    expect(serpCrumbs('example.com', undefined, undefined)).toBe('example.com')
  })

  it('orezanie na hranici slova s „…“', () => {
    expect(clip('krátky', 60)).toBe('krátky')
    expect(clip('Jedna dva tri štyri päť', 12)).toBe('Jedna dva…')
  })

  it('verdikt z vykreslených textov', () => {
    const desc = 'x'.repeat(140)
    expect(serpVerdict('T'.repeat(45), desc)).toBe('ok')
    expect(serpVerdict('T'.repeat(61), desc)).toBe('titleLong')
    expect(serpVerdict('T'.repeat(10), desc)).toBe('titleShort')
    expect(serpVerdict('T'.repeat(45), 'x'.repeat(161))).toBe('descriptionLong')
    expect(serpVerdict('T'.repeat(45), '')).toBe('descriptionShort')
  })
})

describe('verdikt s dĺžkou', () => {
  it('počet znakov textu, ktorého sa verdikt týka', () => {
    expect(verdictCount('titleLong', 'T'.repeat(69), 'x'.repeat(140))).toBe(69)
    expect(verdictCount('descriptionShort', 'T'.repeat(45), 'x'.repeat(80))).toBe(80)
    expect(verdictCount('ok', 'T'.repeat(45), 'x'.repeat(140))).toBe(140)
  })
})
