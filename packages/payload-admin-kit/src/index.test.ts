import type { Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { adminKit, defaultLabels } from './index'

const brand = {
  name: 'Testovací web',
  icon: { src: '/icon.png', alt: 'Ikona' },
}

const run = (config: Config, options = { brand }) => adminKit(options)(config) as Config

describe('adminKit', () => {
  it('zachová existujúci admin config a doplní graphics', () => {
    const Nav = { path: '/components/Nav#Nav' }
    const config = {
      secret: 'x',
      collections: [{ slug: 'posts', fields: [] }],
      admin: {
        user: 'users',
        meta: { titleSuffix: ' · Test' },
        importMap: { baseDir: '/src' },
        components: { Nav, graphics: {} },
      },
    } as unknown as Config

    const out = run(config)

    expect(out.secret).toBe('x')
    // Kolekcie ostanú (Nav im len pridá hooky na vymazanie cache počtov).
    expect(out.collections?.map((c) => c.slug)).toEqual(['posts'])
    // Polia ostanú; kit pridá len nadpis záznamu (ui pole hlavičky dokumentu, konzistencia D2).
    expect(out.collections?.[0].fields).toEqual([
      expect.objectContaining({ name: 'kitDocHeading', type: 'ui' }),
    ])
    expect(out.admin?.user).toBe('users')
    expect(out.admin?.meta).toEqual({ titleSuffix: ' · Test' })
    expect(out.admin?.importMap).toEqual({ baseDir: '/src' })
    expect(out.admin?.components?.Nav).toBe(Nav)

    const props = { brand, labels: defaultLabels }
    expect(out.admin?.components?.graphics).toEqual({
      Logo: { path: '@gym-cms/admin-kit/rsc#Logo', serverProps: props },
      Icon: { path: '@gym-cms/admin-kit/rsc#Icon', serverProps: props },
    })
  })

  it('funguje aj bez admin configu', () => {
    const out = run({ secret: 'x' } as Config)
    expect(out.admin?.components?.graphics?.Logo).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#Logo',
    })
  })

  it('grafika nastavená projektom má prednosť', () => {
    const Logo = '/components/MyLogo#MyLogo'
    const out = run({ secret: 'x', admin: { components: { graphics: { Logo } } } } as Config)
    expect(out.admin?.components?.graphics?.Logo).toBe(Logo)
    expect(out.admin?.components?.graphics?.Icon).toMatchObject({
      path: '@gym-cms/admin-kit/rsc#Icon',
    })
  })

  it('texty UI majú slovenské defaulty a dajú sa prepísať', () => {
    const graphicsProps = (config: Config) => {
      const logo = config.admin?.components?.graphics?.Logo
      return typeof logo === 'object' && logo ? logo.serverProps : undefined
    }

    expect(graphicsProps(run({ secret: 'x' } as Config))).toMatchObject({
      labels: { loginTitle: 'Prihlásenie do administrácie' },
    })
    const custom = adminKit({ brand, labels: { loginTitle: 'Správa webu' } })({
      secret: 'x',
    } as Config)
    expect(graphicsProps(custom as Config)).toMatchObject({
      labels: { loginTitle: 'Správa webu', loginNote: defaultLabels.loginNote },
    })
  })

  it('nemení vstupný config', () => {
    const config = { secret: 'x', admin: { components: { graphics: {} } } } as Config
    run(config)
    expect(config.admin?.components?.graphics).toEqual({})
  })
})
