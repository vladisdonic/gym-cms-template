import type { ReactNode } from 'react'

import { defaultRecordLabels } from './labels'

type Props = {
  children: ReactNode
  /** Nadpis nad náhľadom; predvolene „Náhľad na webe“. */
  label?: string
  /** Štítok s bodkou vpravo; predvolene „Naživo“, `false` = bez štítku. */
  live?: string | false
  /** Názov pre čítačku obrazovky (`aria-label` panelu); predvolene `label`. */
  ariaLabel?: string
}

/**
 * Mini náhľad webu vedľa formulára záznamu. Obsah je vždy svetlý — aj
 * v tmavom admine ukazuje web (premenné `--site-*` z tokens.css sa s režimom nemenia).
 * Projekt ho vloží ako `ui` pole (`kitRecord.preview`) a obsah poskladá z tried `.kit-site*`.
 */
export function RecordPreview({ children, label, live, ariaLabel }: Props) {
  const title = label ?? defaultRecordLabels.preview
  const badge = live === undefined ? defaultRecordLabels.live : live
  return (
    <aside className="kit-record-preview" aria-label={ariaLabel ?? title}>
      <div className="kit-record-preview__head">
        <span className="kit-record-preview__label">{title}</span>
        {badge && (
          <span className="kit-record-preview__live">
            <span className="kit-record-preview__dot" aria-hidden="true" />
            {badge}
          </span>
        )}
      </div>
      <div className="kit-site">{children}</div>
    </aside>
  )
}
