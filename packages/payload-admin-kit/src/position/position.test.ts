import { describe, expect, it } from 'vitest'

import { kitPosition } from './config'
import { formatPosition, parsePositionValue, siblingPath } from './model'

describe('výrez fotky klikom', () => {
  it('hodnota → bod: celé percentá 0–100, prázdne a neplatné = stred', () => {
    expect(parsePositionValue('62% 38%')).toEqual({ x: 62, y: 38 })
    expect(parsePositionValue(' 10.6%   99.4% ')).toEqual({ x: 11, y: 99 })
    expect(parsePositionValue('120% -5%')).toEqual({ x: 100, y: 0 })
    expect(parsePositionValue('40%')).toEqual({ x: 40, y: 40 })
    expect(parsePositionValue('')).toEqual({ x: 50, y: 50 })
    expect(parsePositionValue('center top')).toEqual({ x: 50, y: 50 })
    expect(parsePositionValue(null)).toEqual({ x: 50, y: 50 })
  })

  it('bod → hodnota: celé percentá s medzerou, orezané', () => {
    expect(formatPosition({ x: 62.4, y: 38.6 })).toBe('62% 39%')
    expect(formatPosition({ x: -3, y: 140 })).toBe('0% 100%')
  })

  it('súrodenecká cesta v skupine, poli aj bloku', () => {
    expect(siblingPath('cover.position', 'image')).toBe('cover.image')
    expect(siblingPath('items.0.photo.position', 'image')).toBe('items.0.photo.image')
    expect(siblingPath('position', 'image')).toBe('image')
  })

  it('kitPosition.picker: afterInput komponent s predvolenými textami', () => {
    expect(kitPosition.picker()).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#PositionAfterInput',
      clientProps: { kit: { image: 'image', relationTo: 'media', labels: { reset: 'Na stred' } } },
    })
  })
})
