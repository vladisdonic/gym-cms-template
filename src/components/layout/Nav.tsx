import Link from 'next/link'
import React from 'react'

import { Btn } from '@/components/ui/Btn'
import type { Site } from '@/payload-types'
import { NAV, type NavCurrent } from '@/lib/copy'
import { navCurrent, navHref } from '@/lib/nav'

import { Logo } from './Logo'
import { MobileMenu, type MobileMenuItem } from './MobileMenu'

const FIRST_TRAINING = '/prvy-trening'

/**
 * Hlavička `header.nav`. Aktívna položka `.is-cur` + `aria-current`;
 * na `/prvy-trening` je CTA `btn-solid` s `aria-current`. Kotvy HP sú z podstránok `/#…`.
 */
export function Nav({ site, current }: { site: Site; current?: NavCurrent | null }) {
  const onHome = current === 'home'
  const items: MobileMenuItem[] = NAV.items.map((item) => ({
    label: item.label,
    href: navHref(item.target, onHome),
    current: navCurrent(item.target, current),
  }))
  const ctaCurrent = current === 'prvy-trening'

  return (
    <header className="nav">
      <a className="skip btn btn-solid" href="#obsah">
        {NAV.skip}
      </a>
      <Link href="/" aria-label={NAV.logoLabel} className="nav-logo">
        <Logo width={152} />
      </Link>
      <nav className="nav-links m" aria-label={NAV.label}>
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={item.current ? 'is-cur' : undefined}
            aria-current={item.current}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <Btn
        href={FIRST_TRAINING}
        solid={ctaCurrent}
        aria-current={ctaCurrent ? 'page' : undefined}
        className="nav-cta"
      >
        {site.navCtaLabel}
      </Btn>
      <MobileMenu
        items={items}
        cta={{ label: site.navCtaLabel, href: FIRST_TRAINING, current: ctaCurrent }}
        contact={{ phone: site.phone, email: site.email }}
      />
    </header>
  )
}
