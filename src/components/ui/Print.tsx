import React from 'react'

import { type Anim } from './anim'
import { Img, type ImageRefValue } from './Img'

type Props = {
  image: ImageRefValue
  /** Popiska pod fotkou; default `imageRef.caption`. */
  caption?: string | null
  /** Pootočenie v stupňoch podľa kontextu (časová os ±1°, prvý tréning −1,4°); pri hoveri sa vyrovná. */
  tilt?: number
  /** `<figure>` + `<figcaption>` (prvý tréning) namiesto `<div>` + `<p>` (časová os). */
  figure?: boolean
  sizes?: string
  anim?: Anim
  className?: string
  imgStyle?: React.CSSProperties
}

/** Fotka v bielom ráme s mono popiskou `.print` (gg.css r. 93–98). */
export function Print({
  image,
  caption,
  tilt,
  figure,
  sizes = '(max-width: 760px) 80vw, 420px',
  anim = 'develop',
  className,
  imgStyle,
}: Props) {
  const text = caption ?? image.caption
  const cls = ['print', tilt !== undefined && 'is-tilt', className].filter(Boolean).join(' ')
  const style = tilt !== undefined ? ({ '--tilt': `${tilt}deg` } as React.CSSProperties) : undefined
  const img = <Img image={image} sizes={sizes} anim={anim} style={imgStyle} />
  if (figure) {
    return (
      <figure className={cls} style={style}>
        {img}
        {text && <figcaption className="m m--paper">{text}</figcaption>}
      </figure>
    )
  }
  return (
    <div className={cls} style={style}>
      {img}
      {text && <p className="m m--paper">{text}</p>}
    </div>
  )
}
