import type { Metadata } from 'next'
import React from 'react'

import { Chapters } from '@/components/home/Chapters'
import { CitySupport } from '@/components/home/CitySupport'
import { ClubRules } from '@/components/home/ClubRules'
import { ContactSheet } from '@/components/home/ContactSheet'
import { FindUs } from '@/components/home/FindUs'
import { Hero } from '@/components/home/Hero'
import { Lineup } from '@/components/home/Lineup'
import { PosterQuiz } from '@/components/home/PosterQuiz'
import { Story } from '@/components/home/Story'
import { Timeline } from '@/components/home/Timeline'
import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { Section } from '@/components/layout/Section'
import { RouteMap } from '@/components/map/RouteMap'
import { globalFields } from '@/lib/fieldFocus'
import { getGlobal, getHomePage, getSite } from '@/lib/queries'
import { pageMetadata } from '@/lib/seo'
import '@/styles/home.css'

export async function generateMetadata(): Promise<Metadata> {
  const [site, home] = await Promise.all([getSite(), getGlobal('home')])
  return pageMetadata({ site, seo: home.seo, path: '/', home: true })
}

// Sekcie v poradí návrhu. Každá sekcia je vlastný komponent so svojou
// <Section glow="none"> — homepage je v dizajne čisto čierna (3.4); ,  a  menia len svoj komponent.
export default async function HomePage() {
  const data = await getHomePage()
  const { site, home } = data
  return (
    <>
      <Nav site={site} current="home" />
      <main id="obsah">
        <Hero hero={home.hero} />
        <Story story={home.story} />
        <Chapters
          chapters={home.chapters}
          field={await globalFields('home')}
          trainers={data.trainers}
          slots={data.slots}
          site={site}
        />
        <ContactSheet sheet={home.sheet} site={site} />
        <Lineup lineup={home.lineup} fighters={data.fighters} />
        <Timeline timeline={home.timeline} entries={data.timeline} />
        <ClubRules rules={data.clubRules} />
        <PosterQuiz tournament={data.tournament} quiz={data.quiz} slots={data.slots} />
        {/* Kontakt + mapka + podpora + pätička sú na HP jedna sekcia bez glow (3.4). */}
        <Section glow="none" id="kontakt" className="sec-contact" aria-labelledby="kde">
          <div className="wrap">
            <FindUs find={home.find} site={site} />
            <div id="mapa" className="home-map">
              <RouteMap directions={data.directions} site={site} />
            </div>
            <CitySupport support={data.citySupport} />
            <Footer site={site} embedded onHome />
          </div>
        </Section>
      </main>
    </>
  )
}
