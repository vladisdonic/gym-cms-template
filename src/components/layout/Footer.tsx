import Link from 'next/link'
import React from 'react'

import type { Site } from '@/payload-types'
import { FOOTER } from '@/lib/copy'
import { navHref } from '@/lib/nav'

import { Logo } from './Logo'
import type { Glow } from './Section'

type Props = {
  site: Site
  /** `full` = 4 stĺpce + spodný riadok; `minimal` = jeden riadok s adresou (Prvý tréning). */
  variant?: 'full' | 'minimal'
  /** Strana glow (3.4). */
  glow?: Glow
  /** Homepage: pätička je vnútri sekcie Kontakt (`.wrap` dodá sekcia), bez vlastného `<footer>`. */
  embedded?: boolean
  onHome?: boolean
}

type FootLink = { label: string; href: string | null | undefined }

const clean = (links: FootLink[]) =>
  links.flatMap((l) => {
    const href = l.href?.trim()
    return href ? [{ label: l.label, href }] : [] // prázdna URL = odkaz sa nezobrazí
  })

function Col({ title, links }: { title: string; links: FootLink[] }) {
  const visible = clean(links)
  return (
    <div className="col m">
      <span className="foot-h">{title}</span>
      {visible.map((l) => (
        <Link key={l.label} href={l.href}>
          {l.label}
        </Link>
      ))}
    </div>
  )
}

/** Pätička. */
export function Footer({ site, variant = 'full', glow = 'l', embedded, onHome = false }: Props) {
  const credit = <p className="m credit">{FOOTER.credit}</p>
  const copyright = <p className="m m--mute">{site.footer.copyright}</p>

  const body =
    variant === 'minimal' ? (
      <div className="foot-bar foot-bar--min">
        {copyright}
        <p className="m m--mute">
          {site.address.street}, {site.address.city} · {site.email}
        </p>
        {credit}
      </div>
    ) : (
      <>
        <div className="foot">
          <div className="col foot-brand">
            <Logo width={200} />
            <p className="m m--mute">
              {site.legalName}
              <br />
              IČO {site.ico} · DIČ {site.dic}
            </p>
          </div>
          <Col
            title={FOOTER.club.title}
            links={FOOTER.club.links.map((l) => ({
              label: l.label,
              href: navHref(l.target, onHome),
            }))}
          />
          <Col
            title={FOOTER.training.title}
            links={[
              ...FOOTER.training.links.map((l) => ({
                label: l.label,
                href: navHref(l.target, onHome),
              })),
              { label: FOOTER.training.kempy, href: site.links?.kempy },
              { label: FOOTER.training.dane, href: site.links?.dane },
            ]}
          />
          <Col
            title={FOOTER.social.title}
            links={[
              { label: FOOTER.social.instagram, href: site.social?.instagram },
              { label: FOOTER.social.facebook, href: site.social?.facebook },
              { label: FOOTER.social.youtube, href: site.social?.youtube },
            ]}
          />
        </div>
        <p className="d foot-mark" aria-hidden="true" data-text={FOOTER.wordmark} />
        <div className="foot-bar">
          {copyright}
          {/* Odkaz na sekciu podpory na HP všade (návrh je nekonzistentný). */}
          <Link className="m m--mute" href={navHref({ anchor: 'podpora' }, onHome)}>
            {site.footer.supportLinkLabel}
          </Link>
          {credit}
        </div>
      </>
    )

  if (embedded) return body
  return (
    <footer className={['foot-sec', glow !== 'none' && `glow-${glow}`].filter(Boolean).join(' ')}>
      <div className="wrap">{body}</div>
    </footer>
  )
}
