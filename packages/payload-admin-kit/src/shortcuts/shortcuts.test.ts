import { describe, expect, it } from 'vitest'

import type { CommandEntity } from '../command/model'
import { formatKeys, formatSteps, isMacPlatform } from './keys'
import {
  collectionFromPath,
  GO_HOME,
  goTargets,
  goToErrors,
  IDLE,
  isEditable,
  resolveKey,
  SEQUENCE_MS,
} from './model'

const href = (path: `/${string}`) => `/admin${path === '/' ? '' : path}`

const entities: CommandEntity[] = [
  { type: 'collections', slug: 'posts', label: 'Článok', plural: 'Články', group: 'Obsah' },
  { type: 'collections', slug: 'fighters', label: 'Zápasník', plural: 'Zápasníci', group: 'Klub' },
  { type: 'globals', slug: 'site', label: 'Nastavenia webu', group: null },
]

const targets = goTargets(
  { [GO_HOME]: 'p', posts: 'c', fighters: 'z', site: 'w' },
  entities,
  'Prehľad',
  href,
)

const press = (key: string, extra: Record<string, unknown> = {}) => ({ key, ...extra })

describe('keys', () => {
  it('rozpozná Mac a ostatné systémy', () => {
    expect(isMacPlatform('MacIntel')).toBe(true)
    expect(isMacPlatform('macOS')).toBe(true)
    expect(isMacPlatform('iPad')).toBe(true)
    expect(isMacPlatform('Win32')).toBe(false)
    expect(isMacPlatform('Linux x86_64')).toBe(false)
  })

  it('formátuje ⌘ na Macu a Ctrl inde', () => {
    expect(formatKeys('mod+k', true)).toBe('⌘K')
    expect(formatKeys('mod+k', false)).toBe('Ctrl+K')
    expect(formatKeys('mod+enter', true)).toBe('⌘↵')
    expect(formatKeys('mod+enter', false)).toBe('Ctrl+↵')
    expect(formatKeys('mod+\\', false)).toBe('Ctrl+\\')
    expect(formatKeys('g c', true)).toBe('G C')
    expect(formatKeys('?', false)).toBe('?')
  })

  it('rozdelí sekvenciu na kroky', () => {
    expect(formatSteps('g c', true)).toEqual(['G', 'C'])
    expect(formatSteps('mod+k', false)).toEqual(['Ctrl+K'])
    expect(formatSteps('mod++', true)).toEqual(['⌘+'])
    expect(formatSteps('up down', false)).toEqual(['↑', '↓'])
  })
})

describe('goTo mapa', () => {
  it('hlási neplatné a zdvojené písmená', () => {
    expect(goToErrors({ posts: 'c', pages: 's' })).toEqual([])
    expect(goToErrors({ posts: 'cc' })).toHaveLength(1)
    expect(goToErrors({ posts: '1' })).toHaveLength(1)
    expect(goToErrors({ posts: 'c', pages: 'C' })).toHaveLength(1)
  })

  it('vynechá kolekcie bez prístupu, kolekcia → zoznam, global → stránka', () => {
    const list = goTargets(
      { [GO_HOME]: 'p', posts: 'c', trainers: 'e', site: 'w' },
      entities,
      'Prehľad',
      href,
    )
    expect(list).toEqual([
      { key: 'p', slug: 'home', label: 'Prehľad', href: '/admin' },
      { key: 'c', slug: 'posts', label: 'Články', href: '/admin/collections/posts' },
      { key: 'w', slug: 'site', label: 'Nastavenia webu', href: '/admin/globals/site' },
    ])
  })
})

describe('kontext', () => {
  it('nájde kolekciu v adrese adminu', () => {
    expect(collectionFromPath('/admin/collections/trainers', '/admin')).toBe('trainers')
    expect(collectionFromPath('/admin/collections/trainers/12', '/admin')).toBe('trainers')
    expect(collectionFromPath('/admin/collections/posts/create', '/admin/')).toBe('posts')
    expect(collectionFromPath('/admin/globals/site', '/admin')).toBeNull()
    expect(collectionFromPath('/admin', '/admin')).toBeNull()
    expect(collectionFromPath('/collections/posts', '/')).toBe('posts')
    expect(collectionFromPath('/blog/collections/posts', '/admin')).toBeNull()
  })

  it('pole na písanie: input, textarea, select, contenteditable', () => {
    expect(isEditable({ tagName: 'INPUT', type: 'text' })).toBe(true)
    expect(isEditable({ tagName: 'input' })).toBe(true)
    expect(isEditable({ tagName: 'INPUT', type: 'checkbox' })).toBe(false)
    expect(isEditable({ tagName: 'TEXTAREA' })).toBe(true)
    expect(isEditable({ tagName: 'SELECT' })).toBe(true)
    expect(isEditable({ tagName: 'DIV', isContentEditable: true })).toBe(true)
    expect(isEditable({ tagName: 'BUTTON' })).toBe(false)
    expect(isEditable(null)).toBe(false)
  })
})

describe('resolveKey', () => {
  const ctx = (over: Partial<Parameters<typeof resolveKey>[1]> = {}) => ({
    state: IDLE,
    now: 1000,
    quick: true,
    targets,
    ...over,
  })

  it('? otvorí prehľad aj bez rýchlych skratiek (Shift je povolený)', () => {
    expect(resolveKey(press('?', { shiftKey: true }), ctx({ quick: false })).action).toEqual({
      type: 'help',
    })
  })

  it('bez zapnutých rýchlych skratiek písmená nerobia nič', () => {
    expect(resolveKey(press('g'), ctx({ quick: false }))).toEqual({
      state: IDLE,
      action: null,
      handled: false,
    })
    expect(resolveKey(press('n'), ctx({ quick: false })).action).toBeNull()
  })

  it('G potom písmeno skočí na cieľ', () => {
    const first = resolveKey(press('g'), ctx())
    expect(first).toEqual({ state: { leader: 1000 }, action: null, handled: true })
    const second = resolveKey(press('c'), ctx({ state: first.state, now: 1500 }))
    expect(second.action).toEqual({ type: 'goto', target: targets[1] })
    expect(second.state).toEqual(IDLE)
  })

  it('porovnáva znak na klávese (QWERTZ: Z je Z), aj s Caps Lock', () => {
    const lead = { leader: 1000 }
    expect(resolveKey(press('z', { code: 'KeyY' }), ctx({ state: lead })).action).toEqual({
      type: 'goto',
      target: targets[2],
    })
    expect(resolveKey(press('C'), ctx({ state: lead })).action).toEqual({
      type: 'goto',
      target: targets[1],
    })
  })

  it('druhý kláves po G sa zje, aj keď skok neexistuje (G N nezaloží záznam)', () => {
    const result = resolveKey(press('n'), ctx({ state: { leader: 1000 } }))
    expect(result).toEqual({ state: IDLE, action: null, handled: true })
  })

  it('po uplynutí času G neplatí', () => {
    const result = resolveKey(press('c'), ctx({ state: { leader: 1000 }, now: 1001 + SEQUENCE_MS }))
    expect(result.action).toBeNull()
    expect(result.handled).toBe(false)
  })

  it('Shift počas sekvencie ju neruší, Shift+písmeno neskočí', () => {
    const lead = { leader: 1000 }
    expect(resolveKey(press('Shift', { shiftKey: true }), ctx({ state: lead })).state).toEqual(lead)
    expect(resolveKey(press('C', { shiftKey: true }), ctx({ state: lead })).action).toBeNull()
    expect(resolveKey(press('G', { shiftKey: true }), ctx()).handled).toBe(false)
  })

  it('N = nový záznam', () => {
    expect(resolveKey(press('n'), ctx()).action).toEqual({ type: 'new' })
  })

  it('s ⌘/Ctrl/Alt to nie je rýchla skratka a sekvencia sa zruší', () => {
    expect(resolveKey(press('n', { metaKey: true }), ctx()).handled).toBe(false)
    expect(resolveKey(press('c', { ctrlKey: true }), ctx({ state: { leader: 1000 } }))).toEqual({
      state: IDLE,
      action: null,
      handled: false,
    })
    expect(resolveKey(press('g', { altKey: true }), ctx()).handled).toBe(false)
  })

  it('opakovanie a skladanie znakov ignoruje', () => {
    expect(resolveKey(press('n', { repeat: true }), ctx()).action).toBeNull()
    expect(resolveKey(press('g', { isComposing: true }), ctx()).handled).toBe(false)
  })

  it('bez cieľov G nezačne sekvenciu', () => {
    expect(resolveKey(press('g'), ctx({ targets: [] })).handled).toBe(false)
  })
})
