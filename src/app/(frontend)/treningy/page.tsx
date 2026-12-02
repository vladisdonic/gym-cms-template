import '@/styles/subpage.css'
import '@/styles/trainings.css'

import type { Metadata } from 'next'
import React from 'react'

import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { Section } from '@/components/layout/Section'
import { FirstVisit } from '@/components/trainings/FirstVisit'
import { Groups } from '@/components/trainings/Groups'
import { PageHero } from '@/components/trainings/PageHero'
import { Prices } from '@/components/trainings/Prices'
import { Rounds } from '@/components/trainings/Rounds'
import { Timetable } from '@/components/trainings/Timetable'
import { JsonLd } from '@/components/seo/JsonLd'
import { Btn, CtaBand, Eyebrow, Faq, MultiLine } from '@/components/ui'
import { TRAININGS_PAGE } from '@/lib/copy'
import { globalFields, within } from '@/lib/fieldFocus'
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/jsonld'
import { getGlobal, getSite, getTrainingsPage } from '@/lib/queries'
import { getActiveSlots, weekTotals, zonedDay } from '@/lib/schedule'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  const [site, page] = await Promise.all([getSite(), getGlobal('trainings-page')])
  return pageMetadata({
    site,
    seo: page.seo,
    path: '/treningy',
    name: page.hero.title,
    description: page.hero.lede,
  })
}

/** `/treningy`; glow sekcií podľa plánu 3.4. */
export default async function TrainingsPage() {
  const { site, page, pricing, trainings, slots } = await getTrainingsPage()
  // SSG: deň vykreslenia (denný cron pregeneruje web); Timetable si dnešok overí v klientovi.
  const renderDay = zonedDay(new Date())
  const active = getActiveSlots(slots, renderDay)
  const faq = faqJsonLd(page.faq.items ?? [])
  const closures = (page.closures ?? []).map((c) => ({ date: c.date, note: c.note ?? null }))
  const [f, pricingFields] = await Promise.all([
    globalFields('trainings-page'),
    globalFields('pricing'),
  ])

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: TRAININGS_PAGE.crumbHome, path: '/' },
          { name: page.hero.crumb, path: '/treningy' },
        ])}
      />
      {faq && <JsonLd data={faq} />}
      <Nav site={site} current="treningy" />
      <main id="obsah">
        <PageHero hero={page.hero} totals={weekTotals(active)} field={within(f, 'hero')} />
        <Groups
          head={page.groups}
          trainings={trainings}
          slots={active}
          field={within(f, 'groups')}
        />

        <Section glow="r" id="rozvrh" className="sec-tt" aria-labelledby="h-rozvrh">
          <div className="wrap">
            {/* sec-head s mono popisom platnosti vpravo (nie .sec-head-p) a menším odstupom */}
            <div className="sec-head tt-head">
              <div className="sec-head-t">
                <Eyebrow field={f('schedule.eyebrow')}>{page.schedule.eyebrow}</Eyebrow>
                <h2 className="d fs-h2" id="h-rozvrh" {...f('schedule.title')}>
                  <MultiLine text={page.schedule.title} />
                </h2>
              </div>
              {page.schedule.validLabel && (
                <p className="m" {...f('schedule.validLabel')}>
                  {page.schedule.validLabel}
                </p>
              )}
            </div>
            <Timetable slots={slots} closures={closures} renderDay={renderDay} />
            {page.schedule.note && (
              <p className="tt-note" {...f('schedule.note')}>
                <MultiLine text={page.schedule.note} />
              </p>
            )}
          </div>
        </Section>

        <Rounds rounds={page.rounds} field={within(f, 'rounds')} />
        <Prices pricing={pricing} field={pricingFields} />
        <FirstVisit visit={page.firstVisit} field={within(f, 'firstVisit')} />

        <Section glow="l" className="sec-faq" aria-labelledby="h-faq">
          <div className="wrap g-m1 faq-grid">
            <div className="sec-head-t">
              <Eyebrow field={f('faq.eyebrow')}>{page.faq.eyebrow}</Eyebrow>
              <h2 className="d fs-h2-faq" id="h-faq" {...f('faq.title')}>
                <MultiLine text={page.faq.title} />
              </h2>
            </div>
            <Faq items={page.faq.items ?? []} />
          </div>
        </Section>

        <Section glow="r" className="sec-cta" aria-label={page.cta.kicker ?? undefined}>
          <div className="wrap">
            <CtaBand kicker={page.cta.kicker} title={page.cta.title} field={within(f, 'cta')}>
              <Btn href="/prvy-trening" solid arrow="→" {...f('cta.primaryLabel')}>
                {page.cta.primaryLabel}
              </Btn>
              <Btn href={`tel:${site.phone.tel}`}>{site.phone.display}</Btn>
            </CtaBand>
          </div>
        </Section>
      </main>
      <Footer site={site} glow="l" />
    </>
  )
}
