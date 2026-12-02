import Link from 'next/link'
import React from 'react'

import { FieldArea, Img, type ImageRefValue, MultiLine, Thai } from '@/components/ui'
import type { FieldFn } from '@/lib/fieldFocus'

import { type Glow, Section } from './Section'

type HeroStat = { value: string; label: string }

type Props = {
  /** Text za „Gym Starter / “ v drobčekovej navigácii (`crumbHome` je odkaz na úvod). */
  crumbHome: string
  crumb: string
  thai?: string | null
  title: string
  lede: string
  /** `id` nadpisu `h1` (sekcia je ním pomenovaná). */
  headingId: string
  image: ImageRefValue
  /** Tlačidlá `.btn` pod úvodom. */
  buttons?: React.ReactNode
  /** Štatistiky pod tlačidlami (Tréningy: z rozvrhu); prázdne = bez riadku. */
  stats?: HeroStat[]
  glow?: Glow
  /** `id` sekcie (kotva). */
  id?: string
  /** `data-field` v náhľade (A5), relatívne k skupine hlavičky: crumb, title, lede. */
  field?: FieldFn
}

/**
 * Hlavička podstránky `.ph`: drobčeková navigácia, thajský dekor,
 * `h1`, úvod, tlačidlá, štatistiky a fotka. Obsah dodáva volajúci (global alebo blok stránky).
 */
export function PageHeroView({
  crumbHome,
  crumb,
  thai,
  title,
  lede,
  headingId,
  image,
  buttons,
  stats,
  glow = 'r',
  id,
  field,
}: Props) {
  return (
    <Section glow={glow} className="wrap ph" id={id} aria-labelledby={headingId}>
      <div className="ph-grid">
        <div className="ph-txt">
          <p className="m crumb">
            <Link href="/">{crumbHome}</Link> /{' '}
            <FieldArea field={field?.('crumb')} inline>
              {crumb}
            </FieldArea>
          </p>
          <Thai>{thai}</Thai>
          <h1 className="d fs-h1" id={headingId} {...field?.('title')}>
            <MultiLine text={title} />
          </h1>
          <p className="ph-lede" {...field?.('lede')}>
            <MultiLine text={lede} />
          </p>
          {buttons && <div className="btn-row ph-btns">{buttons}</div>}
          {stats && stats.length > 0 && (
            <div className="ph-stats">
              {stats.map((s) => (
                <div key={s.label}>
                  <p className="d fs-d64">{s.value}</p>
                  <p className="m">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <figure className="ph-pic">
          <Img image={image} anim="develop" priority sizes="(max-width: 760px) 100vw, 42vw" />
          {image.caption && <figcaption className="m">{image.caption}</figcaption>}
        </figure>
      </div>
    </Section>
  )
}
