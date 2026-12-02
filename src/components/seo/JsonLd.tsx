import React from 'react'

import { serializeJsonLd } from '@/lib/jsonld'

/** `<script type="application/ld+json">` so štruktúrovanými dátami. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  )
}
