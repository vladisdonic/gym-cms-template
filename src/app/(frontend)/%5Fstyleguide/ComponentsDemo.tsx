import React from 'react'

import { Section } from '@/components/layout/Section'
import {
  Btn,
  CtaBand,
  Eyebrow,
  Faq,
  Img,
  Lnk,
  MultiLine,
  Opt,
  Print,
  SectionHead,
  Tag,
  Thai,
  Ticket,
} from '@/components/ui'
import { getTrainingsPage } from '@/lib/queries'

/** Ukážky UI primitív zo  nad reálnymi dátami zo seedu (Stránka Tréningy, Cenník). */
export async function ComponentsDemo() {
  const { page, pricing, site } = await getTrainingsPage()
  const roundPhoto = page.rounds.items?.[0]?.photo
  return (
    <>
      <h2 className="m sg-h">Komponenty (components/ui)</h2>

      <div className="sg-ui" data-demo="btn">
        <Btn href="/treningy" solid arrow="↓">
          {page.hero.primaryLabel}
        </Btn>
        <Btn href="/prvy-trening">{site.navCtaLabel}</Btn>
        <Btn arrow="→">Button</Btn>
        <Lnk href="/treningy" mono>
          Celý rozvrh →
        </Lnk>
        <Lnk href="/blog">Čítať ďalej →</Lnk>
      </div>
      <div className="sg-ui" data-demo="opt">
        <Opt on={false}>Dospelí</Opt>
        <Opt on>Juniori</Opt>
        <Opt on={false}>Deti</Opt>
        <Tag hot>Štart tu</Tag>
        <Tag>Dospelí</Tag>
      </div>

      <div className="sg-block" data-demo="eyebrow">
        <Thai>{page.hero.thai}</Thai>
        <Eyebrow>{page.groups.eyebrow}</Eyebrow>
        <p className="d fs-d44">
          <MultiLine text={'MultiLine:\nnový riadok = <br>'} />
        </p>
        <p>
          <span className="d chap-no">01</span> <Thai numeral>๑</Thai>
        </p>
      </div>

      <div className="sg-block" data-demo="section-head">
        <SectionHead
          eyebrow={pricing.eyebrow}
          title={pricing.title}
          titleId="sg-cennik"
          aside={pricing.text}
        />
        <div className="sg-tickets">
          {pricing.tickets?.map((t) => (
            <Ticket key={t.id ?? t.title} ticket={t} anim="rise" />
          ))}
        </div>
      </div>

      <div className="sg-block sg-split" data-demo="media">
        <div>
          <p className="m sg-cap">Img — picture AVIF/WebP + object-position</p>
          <Img
            image={page.hero.image}
            sizes="(max-width: 760px) 100vw, 50vw"
            className="sg-img"
            anim="develop"
          />
        </div>
        <div>
          <p className="m sg-cap">Print — tilt −1,4°, hover vyrovná</p>
          {roundPhoto && <Print image={roundPhoto} caption="Obr. 102 — Print" tilt={-1.4} figure />}
        </div>
      </div>

      <div className="sg-block" data-demo="faq">
        <Faq items={page.faq.items ?? []} />
      </div>

      <div className="sg-block" data-demo="cta">
        <CtaBand kicker={page.cta.kicker} title={page.cta.title}>
          <Btn href="/prvy-trening" solid arrow="→">
            {page.cta.primaryLabel}
          </Btn>
          <Btn href={`tel:${site.phone.tel}`}>{site.phone.display}</Btn>
        </CtaBand>
      </div>
    </>
  )
}

/** Section glow (3.4) — musí byť priame dieťa .gg, preto mimo wrapperu styleguidu. */
export function GlowDemo() {
  return (
    <>
      <Section glow="r" className="sg-glow" aria-label="Glow vpravo">
        <div className="wrap">
          <p className="m">Section glow=&quot;r&quot; — 60% 55% at 88% 28%</p>
        </div>
      </Section>
      <Section glow="l" className="sg-glow" aria-label="Glow vľavo">
        <div className="wrap">
          <p className="m">Section glow=&quot;l&quot; — 60% 55% at 10% 35%</p>
        </div>
      </Section>
      <Section glow="none" className="sg-glow" aria-label="Bez glow">
        <div className="wrap">
          <p className="m">Section glow=&quot;none&quot; — --ink</p>
        </div>
      </Section>
    </>
  )
}
