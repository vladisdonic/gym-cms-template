import React from 'react'

import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { Section } from '@/components/layout/Section'
import { Btn } from '@/components/ui/Btn'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { NOT_FOUND } from '@/lib/copy'
import type { Site } from '@/payload-types'

/**
 * Obsah 404 s nav a pätičkou. `app/global-not-found.tsx` (neznáma URL, plné HTML zo servera)
 * aj `(frontend)/not-found.tsx` (`notFound()` v stránke, napr. neznámy článok).
 */
export function NotFoundView({ site }: { site: Site }) {
  return (
    <>
      <Nav site={site} />
      <main id="obsah">
        <Section glow="r" className="shell" aria-labelledby="h-404">
          <div className="wrap shell-404">
            <Eyebrow>{NOT_FOUND.eyebrow}</Eyebrow>
            <h1 className="d fs-h2" id="h-404">
              {NOT_FOUND.title}
            </h1>
            <p className="shell-lede">{NOT_FOUND.text}</p>
            <div className="btn-row">
              <Btn href="/" solid arrow="→">
                {NOT_FOUND.home}
              </Btn>
              <Btn href="/treningy">{NOT_FOUND.trainings}</Btn>
            </div>
          </div>
        </Section>
      </main>
      <Footer site={site} glow="l" />
    </>
  )
}
