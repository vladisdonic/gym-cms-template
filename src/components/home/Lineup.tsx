import React from 'react'

import { Section } from '@/components/layout/Section'
import { animAttr } from '@/components/ui/anim'
import { Img } from '@/components/ui/Img'
import { Tag } from '@/components/ui/Tag'
import { HOME_MID } from '@/lib/copy'
import { globalFields, within } from '@/lib/fieldFocus'
import type { Fighter, Home } from '@/payload-types'
import '@/styles/home-mid.css'

import { MidHead } from './MidHead'

function FighterCard({ fighter, index }: { fighter: Fighter; index: number }) {
  const achievements = (fighter.achievements ?? []).filter((a) => a.text?.trim())
  return (
    <article className="fighter" {...animAttr('rise')}>
      <div className="pic">
        <Img
          image={fighter.photo}
          anim="develop"
          sizes="(max-width: 760px) calc(50vw - 24px), (max-width: 1360px) calc(33.3vw - 43px), 400px"
        />
        <span className="fighter-no m">{HOME_MID.fighterNo(fighter.number ?? index + 1)}</span>
        {fighter.tag && (
          <Tag hot className="fighter-tag">
            {fighter.tag}
          </Tag>
        )}
      </div>
      <h3 className="d fs-d44">
        {fighter.firstName}
        <br />
        {fighter.lastName}
      </h3>
      {achievements.map((a, i) => (
        <p key={a.id ?? i} className="m">
          {a.text}
        </p>
      ))}
    </article>
  )
}

/** 03 — Zápasníci `#zapasnici .lineup`. */
export async function Lineup({
  lineup,
  fighters,
}: {
  lineup: Home['lineup']
  fighters: Fighter[]
}) {
  const f = within(await globalFields('home'), 'lineup')
  return (
    <Section glow="none" id="zapasnici" className="wrap lineup-sec" aria-labelledby="h-zapasnici">
      <MidHead eyebrow={lineup.eyebrow} title={lineup.title} titleId="h-zapasnici" field={f}>
        {lineup.text && (
          <p className="mid-head-p" {...f('text')}>
            {lineup.text}
          </p>
        )}
      </MidHead>
      {fighters.length > 0 && (
        <div className="lineup">
          {fighters.map((fighter, i) => (
            <FighterCard key={fighter.id} fighter={fighter} index={i} />
          ))}
        </div>
      )}
    </Section>
  )
}
