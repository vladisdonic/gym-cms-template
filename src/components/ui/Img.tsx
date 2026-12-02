import React from 'react'

import type { Media } from '@/payload-types'

import { type Anim, animAttr } from './anim'
import { Preload } from './Preload'

/** Hodnota poľa `imageRef`: fotka + kontextový alt, popiska a výrez. */
export type ImageRefValue = {
  image?: number | Media | null
  alt?: string | null
  caption?: string | null
  position?: string | null
}

type Props = {
  /** `imageRef` alebo priamo dokument z Médií. Nenaplnený upload (id bez depth) = nič. */
  image: ImageRefValue | Media | number | null | undefined
  /** Atribút `sizes` pre `srcset`; default celá šírka viewportu. */
  sizes?: string
  /** Prebije alt z imageRef aj z Médií (napr. prázdny alt pre dekor). */
  alt?: string
  className?: string
  style?: React.CSSProperties
  anim?: Anim
  /** Fotka nad záhybom (hero) — `loading="eager"` a `fetchPriority="high"`. */
  priority?: boolean
  /**
   * Ako `priority` a navyše `<link rel=preload>` s `imagesrcset` v hlavičke: LCP obrázok
   * hlbšie v HTML (blog, článok) sa začne sťahovať spolu s fontmi, nie až po nájdení v <body>.
   * Cez `ui/Preload` (klientsky), aby sa nesťahoval už pri prefetchi odkazu na stránku. Hero ho
   * nemá — poster je hneď na začiatku <body>.
   */
  preload?: boolean
  /**
   * `width`/`height` z Médií — len kde CSS nedáva rámček (`width: 100%; height: auto`, logo
   * mesta). Inde by atribúty prebili `aspect-ratio` z gg.css (viď nižšie).
   */
  intrinsic?: boolean
}

type Format = 'avif' | 'webp'
const FORMATS: Format[] = ['avif', 'webp']

const isMedia = (v: unknown): v is Media =>
  typeof v === 'object' && v !== null && 'filename' in v && 'id' in v

/** `srcset` z Payload veľkostí `w{šírka}{formát}` (Media.ts), zoradené podľa šírky. */
export const srcSetFor = (media: Media, format: Format): string => {
  const sizes = (media.sizes ?? {}) as Record<
    string,
    { url?: string | null; width?: number | null } | undefined
  >
  return Object.entries(sizes)
    .filter(([name, s]) => name.endsWith(format) && s?.url && s.width)
    .map(([, s]) => ({ url: s!.url!, width: s!.width! }))
    .sort((a, b) => a.width - b.width)
    .map((s) => `${s.url} ${s.width}w`)
    .join(', ')
}

/**
 * `<picture>` s AVIF/WebP `srcset` z Payload veľkostí a originálom ako fallback (bez next/image).
 * `<picture>` má `display: contents`, triedy a štýly idú na `<img>` ako v návrhu.
 * Bez atribútov width/height (okrem `intrinsic`): tie by sa premietli do CSS `height` a prebili `aspect-ratio`
 * z gg.css (`.print img`, `.ph-pic img`…); rozmer dáva CSS ako v návrhu.
 */
export function Img({
  image,
  sizes = '100vw',
  alt,
  className,
  style,
  anim,
  priority: eager,
  preload,
  intrinsic,
}: Props) {
  const priority = eager || preload
  const ref: ImageRefValue | null = isMedia(image)
    ? { image }
    : typeof image === 'object' && image
      ? image
      : null
  const media = ref && isMedia(ref.image) ? ref.image : null
  if (!media?.url) return null

  const position = ref?.position?.trim()
  const imgStyle = position ? { objectPosition: position, ...style } : style
  const sources = FORMATS.map((format) => ({ format, srcSet: srcSetFor(media, format) })).filter(
    (s) => s.srcSet,
  )
  // Prvý formát (AVIF) s rovnakým srcset a sizes ako <source> → prehliadač vyberie ten istý súbor.
  const [best] = sources

  return (
    <picture>
      {preload && (
        <Preload
          href={media.url}
          as="image"
          fetchPriority="high"
          {...(best && {
            imageSrcSet: best.srcSet,
            imageSizes: sizes,
            type: `image/${best.format}`,
          })}
        />
      )}
      {sources.map((s) => (
        <source key={s.format} type={`image/${s.format}`} srcSet={s.srcSet} sizes={sizes} />
      ))}
      <img
        src={media.url}
        alt={alt ?? (ref?.alt?.trim() || media.alt)}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        width={intrinsic ? (media.width ?? undefined) : undefined}
        height={intrinsic ? (media.height ?? undefined) : undefined}
        className={className}
        style={imgStyle}
        {...animAttr(anim)}
      />
    </picture>
  )
}
