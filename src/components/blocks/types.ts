import type { FieldFn } from '@/lib/fieldFocus'
import type { Page, Site } from '@/payload-types'

import type { Glow } from '@/components/layout/Section'

export type PageBlock = Page['layout'][number]

/** Spoločné props adaptéra bloku. */
export type BlockProps<B extends PageBlock> = {
  block: B
  /** Poradie bloku na stránke (od 0): `id` nadpisov a cesta poľa `layout.<i>`. */
  index: number
  glow: Glow
  site: Site
  /** `data-field` v náhľade (A5), relatívne k bloku (`layout.<i>`). */
  field: FieldFn
}
