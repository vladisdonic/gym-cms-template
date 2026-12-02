import React from 'react'

import { Img } from '@/components/ui/Img'
import type { GalleryBlock } from '@/payload-types'

import { captionOf } from '../caption'

/** Galéria `.art-gal`: 2 stĺpce, `wide` na celú šírku. */
export function Gallery({ items }: Pick<GalleryBlock, 'items'>) {
  if (!items?.length) return null
  return (
    <div className="art-gal">
      {items.map((item, i) => {
        const caption = captionOf(item.photo)
        return (
          <figure key={item.id ?? i} className={item.wide ? 'wide' : undefined}>
            <Img
              image={item.photo}
              anim="develop"
              sizes={
                item.wide ? '(max-width: 760px) 100vw, 780px' : '(max-width: 760px) 100vw, 390px'
              }
            />
            {caption && <figcaption className="m">{caption}</figcaption>}
          </figure>
        )
      })}
    </div>
  )
}
