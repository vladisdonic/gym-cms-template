import '@/styles/subpage.css'
import '@/styles/booking.css'

import type { Metadata } from 'next'
import React from 'react'

import { Booking } from '@/components/first-training/Booking'
import { Intro } from '@/components/first-training/Intro'
import { bookingTexts } from '@/components/first-training/types'
import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { Section } from '@/components/layout/Section'
import { JsonLd } from '@/components/seo/JsonLd'
import { FIRST_TRAINING } from '@/lib/copy'
import { toFirstTrainingSlots } from '@/lib/firstTraining'
import { breadcrumbJsonLd } from '@/lib/jsonld'
import { getFirstTrainingPage, getGlobal, getSite } from '@/lib/queries'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  const [site, page] = await Promise.all([getSite(), getGlobal('first-training')])
  return pageMetadata({
    site,
    seo: page.seo,
    path: '/prvy-trening',
    name: page.crumb,
    description: page.lede,
  })
}

/**
 * `/prvy-trening`: kto → kedy → vstupenka a `.ics`. Bez registrácie,
 * bez formulára. Klient dostane rozvrh prvého tréningu so všetkými platnosťami a sviatky
 * a termíny si vypočíta sám — stránka je statická.
 */
export default async function FirstTrainingPage() {
  const { site, page, slots, closures } = await getFirstTrainingPage()
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: FIRST_TRAINING.crumbHome, path: '/' },
          { name: page.crumb, path: '/prvy-trening' },
        ])}
      />
      <Nav site={site} current="prvy-trening" />
      <main id="obsah">
        <Section glow="r" className="wrap ph book-sec" aria-labelledby="h-prvy">
          <div className="book">
            <Intro page={page} site={site} />
            <Booking
              texts={bookingTexts(page)}
              slots={toFirstTrainingSlots(slots)}
              closures={[...closures].sort()}
            />
          </div>
        </Section>
      </main>
      <Footer site={site} variant="minimal" glow="r" />
    </>
  )
}
