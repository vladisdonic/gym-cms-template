import React from 'react'

import { NAV } from '@/lib/copy'

/**
 * Logo z `/public` (468 × 160). V nav 152 px, v pätičke 200 px (návrh).
 * AVIF 468 × 160 (21 kB, sharp q80 z PNG — rovnaký rozmer) s PNG (55 kB) ako fallback.
 * AVIF 304 × 104 (14 kB, sharp q80) pre nav na mobile — 152 px pri DPR ≤ 2. Pätička (200 px)
 * vyberie 468w → `lazy`, aby sa pred LCP nesťahovali oba súbory.
 */
export function Logo({ width }: { width: 152 | 200 }) {
  return (
    // Bez next/image: statické súbory z /public, rozmery sú pevné.
    <picture>
      <source
        type="image/avif"
        srcSet="/logo-304.avif 304w, /logo.avif 468w"
        sizes={`${width}px`}
      />
      <img
        className="logo"
        src="/logo.png"
        alt={NAV.logoAlt}
        width={width}
        height={Math.round((width * 160) / 468)}
        loading={width === 200 ? 'lazy' : undefined}
        decoding="async"
      />
    </picture>
  )
}
