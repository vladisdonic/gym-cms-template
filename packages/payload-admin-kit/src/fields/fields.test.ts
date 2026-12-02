import type { ArrayField, Config, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { kitField } from './config'
import { defaultFieldsLabels } from './labels'
import {
  charLength,
  counterState,
  formatLabel,
  getPath,
  prefixText,
  rowNumberText,
  rowTitle,
  stepDisabled,
  stepValue,
} from './model'
import { decorateFields, rowTitleField, withFields } from './plugin'

const RSC = '@gym-cms/admin-kit/rsc'

describe('model', () => {
  it('counterState: v rozsahu ok, nad max over, bez min nič', () => {
    expect(counterState(42, { min: 30, max: 60 })).toBe('ok')
    expect(counterState(29, { min: 30, max: 60 })).toBeUndefined()
    expect(counterState(61, { min: 30, max: 60 })).toBe('over')
    expect(counterState(60, { max: 60 })).toBeUndefined()
  })

  it('charLength počíta znaky, nie UTF-16 jednotky', () => {
    expect(charLength('Žltý kôň')).toBe(8)
    expect(charLength('🥊 ring')).toBe(6)
    expect(charLength(null)).toBe(0)
  })

  it('prefixText: doména + cesta bez zdvojených lomítok', () => {
    expect(prefixText('example.com')).toBe('example.com/')
    expect(prefixText('example.com', 'blog/')).toBe('example.com/blog/')
    expect(prefixText('example.com/', '/blog')).toBe('example.com/blog/')
    expect(prefixText(undefined, 'blog')).toBe('blog/')
    expect(prefixText(undefined)).toBe('/')
  })

  it('stepValue rešpektuje krok, min a max', () => {
    expect(stepValue(3, 1, {})).toBe(4)
    expect(stepValue(3, -1, { min: 3 })).toBe(3)
    expect(stepValue(240, 1, { max: 240 })).toBe(240)
    expect(stepValue(0.1, 1, { step: 0.2 })).toBe(0.3)
    expect(stepValue(null, 1, { min: 15 })).toBe(15)
    expect(stepValue(undefined, -1, {})).toBe(0)
  })

  it('stepDisabled na hranici', () => {
    expect(stepDisabled(15, -1, { min: 15 })).toBe(true)
    expect(stepDisabled(16, -1, { min: 15 })).toBe(false)
    expect(stepDisabled(240, 1, { max: 240 })).toBe(true)
    expect(stepDisabled(null, 1, { max: 240 })).toBe(false)
  })

  it('riadok array: číslo, titulok, cesta', () => {
    expect(rowNumberText(0)).toBe('01')
    expect(rowNumberText(11)).toBe('12')
    expect(rowTitle('\n  Prvý riadok\nďalší')).toBe('Prvý riadok')
    expect(rowTitle('   ')).toBeUndefined()
    expect(getPath({ photo: { caption: 'A' } }, 'photo.caption')).toBe('A')
    expect(getPath(undefined, 'a.b')).toBeUndefined()
    expect(formatLabel('{count} z max. {max}', { count: 3, max: 6 })).toBe('3 z max. 6')
  })
})

describe('kitField', () => {
  it('counter a unit sú komponenty kitu s clientProps', () => {
    expect(kitField.counter({ max: 60, min: 30 })).toEqual({
      path: `${RSC}#CharCounter`,
      clientProps: { max: 60, min: 30 },
    })
    expect(kitField.unit('€')).toEqual({ path: `${RSC}#FieldUnit`, clientProps: { unit: '€' } })
  })

  it('stepper vráti beforeInput − a afterInput +', () => {
    const { beforeInput, afterInput } = kitField.stepper({ step: 5 })
    expect(beforeInput).toEqual([
      { path: `${RSC}#StepButton`, clientProps: { direction: -1, step: 5 } },
    ])
    expect(afterInput).toEqual([
      { path: `${RSC}#StepButton`, clientProps: { direction: 1, step: 5 } },
    ])
  })

  it('prefix zachová clientProps pôvodného Field komponentu (useAsSlug)', () => {
    const field = { path: '@payloadcms/next/client#SlugField', clientProps: { useAsSlug: 'title' } }
    expect(kitField.prefix({ path: 'blog/', field })).toEqual({
      path: `${RSC}#PrefixField`,
      clientProps: { useAsSlug: 'title', prefixPath: 'blog/' },
    })
    expect(kitField.prefix()).toEqual({ path: `${RSC}#PrefixField`, clientProps: {} })
  })
})

const tags: ArrayField = {
  name: 'tags',
  type: 'array',
  labels: { singular: 'Štítok', plural: 'Štítky' },
  fields: [{ type: 'row', fields: [{ name: 'label', type: 'text' }] }],
}

describe('plugin', () => {
  it('rowTitleField: prvé textové pole cez row/collapsible, nie v skupine', () => {
    expect(rowTitleField(tags.fields)).toBe('label')
    expect(
      rowTitleField([
        { name: 'photo', type: 'group', fields: [{ name: 'alt', type: 'text' }] },
        { name: 'wide', type: 'checkbox' },
      ]),
    ).toBeUndefined()
    expect(
      rowTitleField([
        { type: 'collapsible', label: 'X', fields: [{ name: 'body', type: 'textarea' }] },
      ]),
    ).toBe('body')
  })

  it('array dostane RowLabel; počet len pri maxRows ≠ minRows', () => {
    const [plain, limited, fixed] = decorateFields(
      [tags, { ...tags, name: 'a', maxRows: 6 }, { ...tags, name: 'b', minRows: 3, maxRows: 3 }],
      defaultFieldsLabels,
    ) as ArrayField[]
    expect(plain.admin?.components?.RowLabel).toEqual({
      path: `${RSC}#ArrayRowLabel`,
      clientProps: { title: 'label', fallback: 'Štítok' },
    })
    expect(plain.admin?.components?.beforeInput).toBeUndefined()
    expect(limited.admin?.components?.beforeInput).toEqual([
      { path: `${RSC}#ArrayRowCount`, clientProps: { max: 6, label: '{count} z max. {max}' } },
    ])
    expect(fixed.admin?.components?.beforeInput).toBeUndefined()
  })

  it('vlastný RowLabel nemení; nezmenené polia ostanú v rovnakej referencii', () => {
    const own = { ...tags, admin: { components: { RowLabel: '/x#Own' } } } satisfies ArrayField
    const [out] = decorateFields([own], defaultFieldsLabels) as ArrayField[]
    expect(out.admin?.components?.RowLabel).toBe('/x#Own')
    const fields: Field[] = [{ name: 'title', type: 'text' }]
    expect(decorateFields(fields, defaultFieldsLabels)).toBe(fields)
  })

  it('prejde záložky, skupiny a bloky', () => {
    const fields: Field[] = [
      {
        type: 'tabs',
        tabs: [{ label: 'A', fields: [{ name: 'g', type: 'group', fields: [tags] }] }],
      },
      { name: 'layout', type: 'blocks', blocks: [{ slug: 'x', fields: [tags] }] },
    ]
    const out = decorateFields(fields, defaultFieldsLabels)
    const tab = out[0] as Extract<Field, { type: 'tabs' }>
    const group = tab.tabs[0].fields[0] as Extract<Field, { type: 'group' }>
    expect((group.fields[0] as ArrayField).admin?.components?.RowLabel).toBeTruthy()
    const blocks = out[1] as Extract<Field, { type: 'blocks' }>
    expect((blocks.blocks[0].fields[0] as ArrayField).admin?.components?.RowLabel).toBeTruthy()
  })

  it('withFields uloží doménu do config.custom a spracuje kolekcie, globaly aj bloky', () => {
    const config = {
      custom: { other: 1 },
      collections: [{ slug: 'posts', fields: [{ name: 'title', type: 'text' }] }],
      globals: [{ slug: 'site', fields: [tags] }],
      blocks: [{ slug: 'b', fields: [tags] }],
    } as unknown as Config
    const out = withFields(config, { brand: { name: 'Web', domain: 'example.com' } })
    expect(out.custom).toEqual({ other: 1, adminKit: { domain: 'example.com' } })
    expect(out.collections).toBe(config.collections)
    expect((out.globals?.[0].fields[0] as ArrayField).admin?.components?.RowLabel).toBeTruthy()
    expect((out.blocks?.[0].fields[0] as ArrayField).admin?.components?.RowLabel).toBeTruthy()
  })

  it('arrays: false a bez domény config nemení', () => {
    const config = { globals: [{ slug: 'site', fields: [tags] }] } as unknown as Config
    expect(withFields(config, { brand: { name: 'Web' }, fields: { arrays: false } })).toBe(config)
  })
})
