import React from 'react'

import { Btn } from '@/components/ui/Btn'
import { Img, type ImageRefValue } from '@/components/ui/Img'
import { MultiLine } from '@/components/ui/MultiLine'
import { Preload } from '@/components/ui/Preload'
import { Thai } from '@/components/ui/Thai'
import { HOME } from '@/lib/copy'
import { globalFields, within } from '@/lib/fieldFocus'
import type { Home, Media } from '@/payload-types'
import { CASLON_ITALIC_PRELOAD } from '@/styles/fonts'

import { HeroScroll } from '@/components/motion/HeroScroll'

import { HeroVideo } from './HeroVideo'

const asMedia = (v: number | Media | null | undefined): Media | null =>
  typeof v === 'object' && v ? v : null

/**
 * Poster (16 : 9) vypĺňa hero cez `object-fit: cover`. Na výšku (mobil) je vykreslená šírka
 * ~výška × 16/9, nie šírka okna — inak by prehliadač vybral rozmazanú malú veľkosť.
 */
const POSTER_SIZES = '(orientation: portrait) 178vh, 100vw'

function HeroSide({ side, image }: { side: 'l' | 'r'; image: ImageRefValue }) {
  return (
    <figure className={`hero-side ${side}`}>
      <Img image={image} sizes="min(23vw, 360px)" />
      {image.caption && <figcaption className="m">{image.caption}</figcaption>}
    </figure>
  )
}

/**
 * `section#top.hero`. Bez JS a pri reduced motion statický stav: výška
 * 820 px (≤760 px: 720 px), plné video, bočné fotky a popiska ukryté. Pripnutie (`.is-pinned`,
 * `--heroH`) a zoom-out riadi `motion/HeroScroll`.
 */
export async function Hero({ hero }: { hero: Home['hero'] }) {
  const f = within(await globalFields('home'), 'hero')
  const video = asMedia(hero.video)
  const poster = asMedia(hero.poster)

  return (
    <HeroScroll id="top" className="hero" aria-label={HOME.hero.label}>
      {CASLON_ITALIC_PRELOAD.map((href) => (
        <Preload key={href} href={href} as="font" type="font/woff2" crossOrigin="anonymous" />
      ))}
      <div className="hero-stage">
        {hero.bgWord && (
          <div className="hero-bgword d" aria-hidden="true">
            {hero.bgWord}
          </div>
        )}
        <HeroSide side="l" image={hero.sideLeft} />
        <HeroSide side="r" image={hero.sideRight} />
        {hero.caption && (
          <p className="hero-cap m" {...f('caption')}>
            {hero.caption}
          </p>
        )}
        <div className="hero-media">
          <div className="hero-zoom">
            {poster && (
              <Img
                image={poster}
                className="hero-img hero-poster"
                sizes={POSTER_SIZES}
                alt=""
                priority
              />
            )}
            <HeroVideo src={video?.url} label={video?.alt} />
          </div>
        </div>
        <div className="hero-scrim" />
        {hero.tagLabel && (
          <div className="hero-tag m">
            <span className="rec" aria-hidden="true" />
            <span {...f('tagLabel')}>{hero.tagLabel}</span>
          </div>
        )}
        <div className="hero-copy">
          <div>
            <Thai>{hero.thai}</Thai>
            <p className="m hero-eyebrow" {...f('eyebrow')}>
              {hero.eyebrow}
            </p>
            <h1 className="d hero-title" {...f('title')}>
              <MultiLine text={hero.title} />
            </h1>
          </div>
          <div className="hero-cta">
            <p className="hero-lede" {...f('lede')}>
              {hero.lede}
            </p>
            <Btn solid arrow="→" href="/prvy-trening" {...f('ctaLabel')}>
              {hero.ctaLabel}
            </Btn>
            <p className="m">
              {HOME.hero.scroll} <span aria-hidden="true">↓</span>
            </p>
          </div>
        </div>
      </div>
    </HeroScroll>
  )
}
