import React from 'react'

import { Btn } from '@/components/ui'
import type { FieldFn } from '@/lib/fieldFocus'
import { resolveHref } from '@/lib/links'
import type { CtaBandBlock, Site } from '@/payload-types'

type Button = NonNullable<CtaBandBlock['buttons']>[number]

/**
 * Tlačidlá bloku: prvé plné so šípkou `→` (nie pri telefóne), ďalšie obrysové. Tlačidlo bez
 * textu alebo URL (prázdne, koncept stránky) sa nezobrazí; žiadne = `undefined`, blok
 * nevykreslí ani `.btn-row`.
 */
export const blockButtons = (
  buttons: Button[] | null | undefined,
  site: Site,
  /** `data-field` relatívne k bloku; tlačidlá sú `buttons.<i>.label`. */
  field: FieldFn,
): React.ReactNode => {
  const items = (buttons ?? []).flatMap((b, i) => {
    const href = resolveHref(b, site)
    const label = b.label?.trim()
    return href && label ? [{ key: b.id ?? i, href, label, i }] : []
  })
  if (!items.length) return undefined
  return items.map((b, n) => (
    <Btn
      key={b.key}
      href={b.href}
      solid={n === 0}
      arrow={n === 0 && !b.href.startsWith('tel:') ? '→' : undefined}
      {...field(`buttons.${b.i}.label`)}
    >
      {b.label}
    </Btn>
  ))
}
