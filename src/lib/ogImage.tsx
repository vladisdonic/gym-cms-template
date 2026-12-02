/**
 * OG obrázok 1200 × 630 cez `next/og`: tmavý podklad s forest glow, červený mono
 * kicker, titulok v Kanite (800) a fotka v papierovom ráme ako `.print` na webe.
 * Fotka sa načíta lokálne z `/media` alebo z R2 a sharp ju vyreže podľa `imageRef.position`.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { ImageResponse } from 'next/og'
import sharp from 'sharp'

import type { Media } from '@/payload-types'

import { NAV } from './copy'
import { LOGO_PATH } from './jsonld'
import { OG_PHOTO, OG_SIZE, cropBox, displayHost, titleFontSize, titleLines } from './og'
import { siteUrl } from './preview'

const COLORS = {
  ink: '#0c0c0b',
  bone: '#ece7dd',
  mute: '#9c978d',
  accent: '#ed243a',
  paperInk: '#3a3834',
  forest: 'rgba(18, 52, 36, 0.55)',
}

const fromRoot = (...parts: string[]) => path.join(process.cwd(), ...parts)

let assets: Promise<{ kanit: Buffer; mono: Buffer; logo: string }> | null = null

/** Fonty (OFL, `src/assets/fonts`) a logo z `/public` — načítané raz na proces. */
const loadAssets = () =>
  (assets ??= Promise.all([
    readFile(fromRoot('src/assets/fonts/Kanit-ExtraBold.ttf')),
    readFile(fromRoot('src/assets/fonts/IBMPlexMono-Medium.ttf')),
    readFile(fromRoot('public', LOGO_PATH)),
  ]).then(([kanit, mono, logo]) => ({
    kanit,
    mono,
    logo: `data:image/png;base64,${logo.toString('base64')}`,
  })))

const readMedia = async (media: Media): Promise<Buffer | null> => {
  if (media.url && /^https?:\/\//.test(media.url)) {
    const res = await fetch(media.url)
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null
  }
  // Bez R2 sú súbory lokálne v /media (Payload staticDir = slug kolekcie).
  return media.filename ? readFile(fromRoot('media', path.basename(media.filename))) : null
}

/** Fotka ako JPEG data URL vo veľkosti printu; video, chýbajúci súbor alebo chyba = null. */
export const loadPhoto = async (
  media: Media | null,
  position?: string | null,
): Promise<string | null> => {
  if (!media || (media.mimeType && !media.mimeType.startsWith('image/'))) return null
  try {
    const input = await readMedia(media)
    if (!input) return null
    const image = sharp(input).rotate()
    const { width, height } = await image.metadata()
    if (!width || !height) return null
    const out = await image
      .extract(cropBox(width, height, OG_PHOTO, position))
      .resize(OG_PHOTO.width * 2, OG_PHOTO.height * 2)
      .jpeg({ quality: 80 })
      .toBuffer()
    return `data:image/jpeg;base64,${out.toString('base64')}`
  } catch {
    return null
  }
}

export type OgCard = {
  /** Titulok; `\n` = nový riadok (multilineText z CMS). */
  title: string | null | undefined
  /** Červený mono riadok nad titulkom. */
  kicker: string
  /** Thajské slovo ako dekor v pozadí (`hero.thai`). */
  thai?: string | null
  photo?: { media: Media | null; position?: string | null; caption?: string | null } | null
}

export async function renderOgImage({ title, kicker, thai, photo }: OgCard) {
  const [{ kanit, mono, logo }, src] = await Promise.all([
    loadAssets(),
    photo ? loadPhoto(photo.media, photo.position) : Promise.resolve(null),
  ])
  // Prázdna DB (nový preview pred seedom) nesmie zhodiť build: titulok z CMS chýba → názov klubu.
  const fromCms = titleLines(title)
  const lines = fromCms.length ? fromCms : [NAV.logoAlt]
  const fontSize = titleFontSize(lines, Boolean(src))

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        backgroundColor: COLORS.ink,
        backgroundImage: `radial-gradient(ellipse 70% 90% at 0% 100%, ${COLORS.forest}, transparent)`,
        color: COLORS.bone,
      }}
    >
      {thai && (
        <div
          style={{
            position: 'absolute',
            left: 48,
            bottom: -60,
            fontFamily: 'Kanit',
            fontWeight: 800,
            fontSize: 220,
            color: 'rgba(236, 231, 221, 0.05)',
            display: 'flex',
          }}
        >
          {thai}
        </div>
      )}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 0 56px 72px',
          width: src ? 660 : 1060,
          height: '100%',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renderuje <img> */}
        <img src={logo} width={164} height={56} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              fontFamily: 'Plex Mono',
              fontSize: 22,
              letterSpacing: 2,
              textTransform: 'uppercase',
              color: COLORS.accent,
              marginBottom: 28,
              display: 'flex',
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontFamily: 'Kanit',
              fontWeight: 800,
              fontSize,
              lineHeight: 1,
              letterSpacing: '-0.005em',
            }}
          >
            {lines.map((line, i) => (
              <div key={i} style={{ display: 'flex' }}>
                {line}
              </div>
            ))}
          </div>
        </div>
        <div
          style={{
            fontFamily: 'Plex Mono',
            fontSize: 20,
            letterSpacing: 1,
            color: COLORS.mute,
            display: 'flex',
          }}
        >
          {displayHost(siteUrl())}
        </div>
      </div>
      {src && (
        <div
          style={{
            position: 'absolute',
            right: 72,
            top: 52,
            display: 'flex',
            flexDirection: 'column',
            padding: '14px 14px 0',
            backgroundColor: COLORS.bone,
            transform: 'rotate(2deg)',
            boxShadow: '0 30px 60px rgba(0, 0, 0, 0.55)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- next/og renderuje <img> */}
          <img src={src} width={OG_PHOTO.width} height={OG_PHOTO.height} alt="" />
          <div
            style={{
              display: 'flex',
              height: 44,
              alignItems: 'center',
              fontFamily: 'Plex Mono',
              fontSize: 14,
              color: COLORS.paperInk,
              maxWidth: OG_PHOTO.width,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            {photo?.caption ?? ''}
          </div>
        </div>
      )}
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Kanit', data: kanit, style: 'normal', weight: 800 },
        { name: 'Plex Mono', data: mono, style: 'normal', weight: 500 },
      ],
    },
  )
}
