import React from 'react'

import { ARTICLE } from '@/lib/copy'

/**
 * Lišta náhľadu konceptu (len v `draftMode`) s odkazom na ukončenie náhľadu
 * (`exitPreviewHref`). Štýl `.preview-bar` je v article.css.
 */
export function PreviewBar({ exitHref }: { exitHref: string }) {
  return (
    <div className="preview-bar" role="status">
      <span className="m">{ARTICLE.preview.label}</span>
      <span className="preview-bar-t">{ARTICLE.preview.text}</span>
      <a className="lnk m" href={exitHref}>
        {ARTICLE.preview.exit}
      </a>
    </div>
  )
}
