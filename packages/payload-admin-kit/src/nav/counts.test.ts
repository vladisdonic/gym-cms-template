import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { clearCounts, COUNT_TTL_MS, countKey, readCount, writeCount } from './counts'
import { defaultNavLabels } from './labels'
import { NavClient } from './NavClient'

vi.mock('@payloadcms/ui', () => ({
  Link: ({ children, href, className }: { children: ReactNode; href: string; className: string }) =>
    createElement('a', { href, className }, children),
  useNav: () => ({ navOpen: false, setNavOpen: () => undefined }),
  usePreferences: () => ({ setPreference: async () => undefined }),
}))
vi.mock('next/navigation', () => ({ usePathname: () => '/admin' }))

describe('cache počtov v paneli', () => {
  it('kľúč podľa používateľa a slugu', () => {
    expect(countKey({ collection: 'users', id: 3 }, 'posts')).toBe('users:3:posts')
    expect(countKey(null, 'posts')).toBe('-:-:posts')
  })

  it('platí do TTL, potom sa načíta znova; clearCounts ju vymaže', () => {
    writeCount('k', 5, 1000)
    expect(readCount('k', 1000 + COUNT_TTL_MS - 1)).toBe(5)
    expect(readCount('k', 1000 + COUNT_TTL_MS)).toBeUndefined()

    writeCount('k', 5)
    clearCounts()
    expect(readCount('k')).toBeUndefined()
  })
})

describe('NavClient — pole hľadania', () => {
  const render = (
    search: boolean,
    { siteUrl = null, role = null }: { siteUrl?: string | null; role?: string | null } = {},
  ) =>
    renderToStaticMarkup(
      createElement(NavClient, {
        model: { sections: [], footer: [] },
        counts: {},
        labels: defaultNavLabels,
        brand: { name: 'Testovací web', icon: null, domain: 'example.com' },
        search,
        account: { name: null, email: 'jan.novak@example.sk', role },
        siteUrl,
        homeHref: '/admin',
        accountHref: '/admin/account',
        logoutHref: '/admin/logout',
      }),
    )

  it('bez palety príkazov (nav.search) sa nezobrazí', () => {
    expect(render(false)).not.toContain('kit-nav__search')
    expect(render(true)).toContain('aria-keyshortcuts="Meta+K Control+K"')
  })

  it('iniciály účtu bez mena z e-mailu', () => {
    expect(render(false)).toContain('<span class="kit-nav__avatar" aria-hidden="true">JN</span>')
  })

  it('značka s doménou a iniciálami na akcente, keď chýba ikona', () => {
    const html = render(false)
    expect(html).toContain('<span class="kit-nav__brand-domain">example.com</span>')
    expect(html).toContain('kit-nav__logo--initial" aria-hidden="true">TW</span>')
  })

  it('„Zobraziť web“ len s adresou webu, rola pod menom', () => {
    expect(render(false)).not.toContain('kit-nav__site')
    const html = render(false, { siteUrl: '/', role: 'Administrátor' })
    expect(html).toContain('href="/" target="_blank"')
    expect(html).toContain('Zobraziť web')
    expect(html).toContain('<span class="kit-nav__who-meta">Administrátor</span>')
    expect(html).toContain('aria-label="Možnosti účtu" aria-expanded="false"')
  })
})
