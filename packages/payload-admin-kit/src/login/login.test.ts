import type { Config } from 'payload'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Logo } from '../graphics/Logo'
import { defaultLabels } from '../labels'
import { kitRecord } from '../record/config'
import { RecordPreview } from '../record/RecordPreview'
import { LoginIntro, LoginNote, loginSubtitle } from './LoginText'
import { lockHint, loginErrorProps } from './model'
import { withLogin } from './plugin'

const brand = { name: 'Gym Starter', domain: 'example.com' }
const props = { brand, labels: defaultLabels }

describe('withLogin', () => {
  it('pridá nadpis pred a poznámku za komponenty projektu', () => {
    const before = '/components/Notice#Notice'
    const after = { path: '/components/Help#Help' }
    const out = withLogin(
      { admin: { components: { beforeLogin: [before], afterLogin: [after] } } } as Config,
      props,
    )
    expect(out.admin?.components?.beforeLogin).toEqual([
      { path: '@gym-cms/admin-kit/rsc#LoginIntro', serverProps: props },
      before,
    ])
    expect(out.admin?.components?.afterLogin).toEqual([
      after,
      {
        path: '@gym-cms/admin-kit/rsc#LoginError',
        clientProps: { kit: loginErrorProps(defaultLabels) },
      },
      { path: '@gym-cms/admin-kit/rsc#LoginNote', serverProps: props },
      {
        path: '@gym-cms/admin-kit/rsc#PasswordToggle',
        clientProps: { kit: { labels: { show: 'Zobraziť heslo', hide: 'Skryť heslo' } } },
      },
    ])
  })

  it('systémový tmavý režim bez prihlásenia: provider za providermi projektu', () => {
    const out = withLogin(
      { cookiePrefix: 'gg', admin: { components: { providers: ['/Own#Own'] } } } as Config,
      props,
    )
    expect(out.admin?.components?.providers).toEqual([
      '/Own#Own',
      { path: '@gym-cms/admin-kit/rsc#SystemTheme', clientProps: { cookie: 'gg-theme' } },
    ])
  })

  it('s pevným admin.theme projektu provider systémového režimu nepridá', () => {
    const out = withLogin({ admin: { theme: 'light' } } as Config, props)
    expect(out.admin?.components?.providers).toBeUndefined()
  })

  it('`login: false` config nemení', () => {
    const config = { admin: {} } as Config
    expect(withLogin(config, props, false)).toBe(config)
  })
})

describe('chyba prihlásenia', () => {
  const kit = loginErrorProps(defaultLabels)

  it('veta o zamknutí z maxLoginAttempts a lockTime so slovenským tvarom minút', () => {
    expect(lockHint(kit, 3, 60_000)).toBe('Po 3 pokusoch sa účet na 1 minútu zamkne.')
    expect(lockHint(kit, 5, 180_000)).toBe('Po 5 pokusoch sa účet na 3 minúty zamkne.')
    expect(lockHint(kit, 5, 600_000)).toBe('Po 5 pokusoch sa účet na 10 minút zamkne.')
  })

  it('bez zamykania (maxLoginAttempts 0 alebo chýba) bez vety', () => {
    expect(lockHint(kit, 0, 600_000)).toBe('')
    expect(lockHint(kit, undefined, undefined)).toBe('')
  })
})

describe('texty prihlásenia', () => {
  it('podnadpis s doménou, bez nej s názvom webu', () => {
    expect(loginSubtitle('Spravuj obsah webu {domain}', brand)).toBe(
      'Spravuj obsah webu example.com',
    )
    expect(loginSubtitle('Spravuj obsah webu {domain}', { name: 'Klub' })).toBe(
      'Spravuj obsah webu Klub',
    )
  })

  it('nadpis je h1, poznámka odsek', () => {
    const html = renderToStaticMarkup(createElement(LoginIntro, props))
    expect(html).toContain('<h1 class="kit-login-intro__title">Prihlásenie do administrácie</h1>')
    expect(renderToStaticMarkup(createElement(LoginNote, props))).toContain(defaultLabels.loginNote)
  })

  it('značka: ikona webu, inak iniciály', () => {
    const withIcon = renderToStaticMarkup(
      createElement(Logo, { ...props, brand: { ...brand, icon: { src: '/icon.png' } } }),
    )
    expect(withIcon).toContain('src="/icon.png"')
    expect(withIcon).toContain('<span class="kit-logo__name">Gym Starter</span>')
    expect(renderToStaticMarkup(createElement(Logo, props))).toContain('>GS</span>')
  })
})

describe('záznam', () => {
  it('kitRecord.preview je ui pole (neukladá sa)', () => {
    expect(kitRecord.preview({ path: '/a#A' })).toEqual({
      name: 'kitPreview',
      type: 'ui',
      admin: { components: { Field: '/a#A' }, disableListColumn: true },
    })
    expect(
      kitRecord.preview({ name: 'p', path: '/a#A', clientProps: { part: 'footer' } }).admin
        ?.components?.Field,
    ).toEqual({ path: '/a#A', clientProps: { part: 'footer' } })
  })

  it('RecordPreview: nadpis, štítok Naživo a obsah v .kit-site', () => {
    const html = renderToStaticMarkup(RecordPreview({ children: 'obsah' }))
    expect(html).toContain('aria-label="Náhľad na webe"')
    expect(html).toContain('Naživo')
    expect(html).toContain('<div class="kit-site">obsah</div>')
    const plain = renderToStaticMarkup(RecordPreview({ live: false, children: 'x' }))
    expect(plain).not.toContain('Naživo')
  })
})
