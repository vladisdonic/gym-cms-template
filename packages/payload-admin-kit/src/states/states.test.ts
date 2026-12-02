import type { CollectionConfig, Config, GlobalConfig } from 'payload'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { adminKit } from '../index'
import { ErrorState } from './ErrorState'
import { defaultErrorLabels, defaultStatesLabels } from './labels'
import { canUndoUnpublish, editorName, errorCode, isOtherEditor, wasUnpublished } from './model'
import { ACTION_DURATION, toastOptions } from './toast-options'
import { withStates } from './plugin'

describe('stavy — model', () => {
  it('dokument upravuje niekto iný: ID objektu aj samotné ID, číslo aj text', () => {
    expect(isOtherEditor({ id: 2 }, 1)).toBe(true)
    expect(isOtherEditor({ id: 1 }, 1)).toBe(false)
    expect(isOtherEditor('1', 1)).toBe(false)
    expect(isOtherEditor(3, '1')).toBe(true)
    expect(isOtherEditor(null, 1)).toBe(false)
    expect(isOtherEditor(undefined, 1)).toBe(false)
  })

  it('meno: name, potom e-mail, inak záložný text', () => {
    expect(editorName({ id: 2, name: ' Martina K. ', email: 'm@k.sk' }, 'Iný')).toBe('Martina K.')
    expect(editorName({ id: 2, name: '', email: 'm@k.sk' }, 'Iný')).toBe('m@k.sk')
    expect(editorName(2, 'Iný')).toBe('Iný')
  })

  it('kód chyby s digestom a časom, bez digestu pomlčka', () => {
    const at = new Date(2026, 10, 16, 22, 31, 4)
    expect(errorCode(defaultErrorLabels.code, '503', at)).toBe('Kód chyby 503 · 22:31:04')
    expect(errorCode(defaultErrorLabels.code, undefined, at)).toBe('Kód chyby — · 22:31:04')
  })
})

describe('withStates', () => {
  const posts: CollectionConfig = {
    slug: 'posts',
    fields: [],
    admin: { components: { edit: { beforeDocumentControls: ['/Own#Own'] } } },
  }
  const open: CollectionConfig = { slug: 'open', fields: [], lockDocuments: false }
  const site: GlobalConfig = { slug: 'site', fields: [] }
  const base = { secret: 'x', collections: [posts, open], globals: [site] } as Config
  const slot = {
    path: '@gym-cms/admin-kit/rsc#DocState',
    clientProps: { kit: { labels: { ...defaultStatesLabels, takeOver: 'Prevziať' } } },
  }

  it('DocState za komponentmi projektu v kolekciách aj globaloch, okrem lockDocuments: false', () => {
    const out = withStates(base, { labels: { takeOver: 'Prevziať' } })
    expect(out.collections?.[0].admin?.components?.edit?.beforeDocumentControls).toEqual([
      '/Own#Own',
      slot,
    ])
    expect(out.collections?.[1]).toBe(open)
    expect(out.globals?.[0].admin?.components?.elements?.beforeDocumentControls).toEqual([slot])
  })

  it('najviac 3 notifikácie, admin.toast projektu má prednosť', () => {
    expect(withStates(base).admin?.toast).toEqual({ limit: 3 })
    const own = withStates({ ...base, admin: { toast: { limit: 5, duration: 6000 } } })
    expect(own.admin?.toast).toEqual({ limit: 5, duration: 6000 })
  })

  it('`states: false` config nemení; adminKit ho zapína predvolene', () => {
    expect(withStates(base, false)).toBe(base)
    const out = adminKit({ brand: { name: 'Klub' } })(base) as Config
    expect(out.admin?.toast?.limit).toBe(3)
  })
})

describe('ErrorState', () => {
  it('karta role="alert" s nadpisom, textom a tlačidlom Skúsiť znova', () => {
    const html = renderToStaticMarkup(
      createElement(ErrorState, {
        error: new Error('x'),
        retry: () => {},
        labels: { title: 'Články sa nepodarilo načítať' },
      }),
    )
    expect(html).toContain('role="alert"')
    expect(html).toContain('<h1 class="kit-state__title">Články sa nepodarilo načítať</h1>')
    expect(html).toContain(defaultErrorLabels.text)
    expect(html).toContain(`<button type="button" class="kit-state__btn">`)
    expect(html).toContain(defaultErrorLabels.retry)
  })
})

describe('toast so „Späť“', () => {
  it('bez akcie nepridáva nič; s akciou predĺži trvanie a pridá triedu tlačidla', () => {
    expect(toastOptions()).toEqual({})
    const withAction = toastOptions({ action: { label: 'Späť', onAction: () => {} } })
    expect(withAction.duration).toBe(ACTION_DURATION)
    expect(withAction.action?.label).toBe('Späť')
    expect(withAction.classNames).toEqual({ actionButton: 'kit-toast-action' })
    expect(toastOptions({ id: 'x', duration: 3000 })).toEqual({ id: 'x', duration: 3000 })
  })

  it('onClick akcie zavolá onAction', () => {
    let called = 0
    const o = toastOptions({ action: { label: 'Späť', onAction: () => void called++ } })
    o.action?.onClick()
    expect(called).toBe(1)
  })

  it('zrušenie publikovania: len v tom istom dokumente a len true → false', () => {
    const a = { key: 'posts//1', published: true }
    expect(wasUnpublished(undefined, { ...a, published: false })).toBe(false)
    expect(wasUnpublished(a, { ...a, published: false })).toBe(true)
    expect(wasUnpublished(a, { key: 'posts//2', published: false })).toBe(false)
    expect(wasUnpublished({ ...a, published: false }, a)).toBe(false)
  })
})

describe('Späť po zrušení publikovania', () => {
  it('len bez neuloženého konceptu', () => {
    expect(canUndoUnpublish(0)).toBe(true)
    expect(canUndoUnpublish(undefined)).toBe(true)
    expect(canUndoUnpublish(2)).toBe(false)
  })
})

describe('RouteLoading provider', () => {
  it('withStates ho pridá za providery projektu', () => {
    const out = withStates({
      secret: 'x',
      admin: { components: { providers: ['/Own#P'] } },
    } as Config)
    expect(out.admin?.components?.providers).toEqual([
      '/Own#P',
      '@gym-cms/admin-kit/rsc#RouteLoading',
      '@gym-cms/admin-kit/rsc#ModalExit',
    ])
  })
})
