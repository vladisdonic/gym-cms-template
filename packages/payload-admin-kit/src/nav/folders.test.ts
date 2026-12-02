import { describe, expect, it } from 'vitest'

import { isFolderOpen, parseFolderPrefs } from './folders'

describe('priečinky panela — zapamätané otvorenie', () => {
  it('z preferences len dvojice názov → boolean', () => {
    expect(parseFolderPrefs({ 'Stránky webu': true, Akcie: false, zle: 'áno' })).toEqual({
      'Stránky webu': true,
      Akcie: false,
    })
    expect(parseFolderPrefs(null)).toEqual({})
    expect(parseFolderPrefs(['x'])).toEqual({})
  })

  it('poradie: klik od príchodu, aktuálna stránka, zapamätaná voľba, predvolené', () => {
    expect(isFolderOpen({ defaultOpen: false, hasActive: false })).toBe(false)
    expect(isFolderOpen({ defaultOpen: false, hasActive: true })).toBe(true)
    expect(isFolderOpen({ defaultOpen: true, hasActive: false })).toBe(true)
    expect(isFolderOpen({ saved: true, defaultOpen: false, hasActive: false })).toBe(true)
    // aktuálna stránka v priečinku ho otvorí aj proti zapamätanému zatvoreniu
    expect(isFolderOpen({ saved: false, defaultOpen: true, hasActive: true })).toBe(true)
    expect(isFolderOpen({ saved: false, defaultOpen: true, hasActive: false })).toBe(false)
    expect(isFolderOpen({ local: true, saved: false, defaultOpen: false, hasActive: false })).toBe(
      true,
    )
    expect(isFolderOpen({ local: false, saved: true, defaultOpen: true, hasActive: true })).toBe(
      false,
    )
  })
})
