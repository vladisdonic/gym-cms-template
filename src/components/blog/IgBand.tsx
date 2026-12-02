import React from 'react'

import { Section } from '@/components/layout/Section'
import { Btn } from '@/components/ui/Btn'
import { BLOG } from '@/lib/copy'
import type { BlogPage, Site } from '@/payload-types'

/**
 * Instagramový pás `.ig-band` — len odkaz, bez embedu.
 * Bez URL Instagramu v Nastaveniach webu sa nezobrazí.
 */
export function IgBand({ site, ig }: { site: Site; ig: BlogPage['ig'] }) {
  const href = site.social?.instagram?.trim()
  if (!href) return null
  return (
    <Section glow="r" className="wrap blog-ig" aria-label={BLOG.igLabel}>
      <div className="ig-band">
        <div className="ig-band-txt">
          {ig.kicker && <p className="m">{ig.kicker}</p>}
          {site.instagramHandle && <h2 className="d fs-ig">{site.instagramHandle}</h2>}
        </div>
        <Btn href={href} arrow="→">
          {ig.buttonLabel}
        </Btn>
      </div>
    </Section>
  )
}
