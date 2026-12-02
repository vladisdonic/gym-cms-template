import type { TextField } from 'payload'
import { describe, expect, it } from 'vitest'

import { imageRef } from '@/fields/imageRef'
import { parsePosition } from '@/lib/og'

// Kit nemá tieto čisté funkcie v exporte balíka; test ich berie priamo zo zdroja.
import {
  formatPosition,
  parsePositionValue,
} from '../../packages/payload-admin-kit/src/position/model'

// Výrez fotky klikom: hodnota z admina musí prejsť validátorom `imageRef`
// a web (`parsePosition` v og.ts, `object-position` v Img) ju musí čítať rovnako.

const position = imageRef({ name: 'cover', label: 'Fotka' }).fields.find(
  (f): f is TextField => 'name' in f && f.name === 'position',
)!
const validate = (value: string) =>
  (position.validate as unknown as (v: unknown) => true | string)(value)

describe('výrez fotky — zhoda s webom', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 100, y: 100 },
    { x: 62.4, y: 38.6 },
    { x: 50, y: 50 },
    { x: -10, y: 130 },
  ]

  it.each(points)('bod %o → platná hodnota, ktorú web prečíta rovnako', (point) => {
    const value = formatPosition(point)
    expect(validate(value)).toBe(true)
    const admin = parsePositionValue(value)
    const [wx, wy] = parsePosition(value)
    expect([admin.x / 100, admin.y / 100]).toEqual([wx, wy])
  })

  it('prázdne pole = stred na webe aj v admine', () => {
    expect(validate('')).toBe(true)
    expect(parsePosition('')).toEqual([0.5, 0.5])
    expect(parsePositionValue('')).toEqual({ x: 50, y: 50 })
  })

  it('pole má výber výrezu pod inputom', () => {
    expect(position.admin?.components?.afterInput).toEqual([
      expect.objectContaining({ path: '@gym-cms/admin-kit/rsc#PositionAfterInput' }),
    ])
  })
})
