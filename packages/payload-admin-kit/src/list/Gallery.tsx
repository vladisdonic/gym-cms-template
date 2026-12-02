'use client'

import { useSelection } from '@payloadcms/ui'

import { StatusPill } from '../cells/Pill'
import { statusView } from '../cells/status'
import type { StatusLabels } from '../cells/types'
import { toDocId } from '../cells/values'
import { usePeek } from './Peek'
import { RowMenu } from './RowMenu'
import type { AdminKitListLabels, GalleryItem } from './types'

type Props = {
  /** Menu „⋯“ na karte; bez neho karta len otvára náhľad. */
  actions?: { collection: string; canCreate: boolean; canDelete: boolean }
  items: GalleryItem[]
  labels: AdminKitListLabels
  pluralLabel: string
  statusLabels: StatusLabels
}

function Thumb({ src, className }: { src?: string; className: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie
    <img className={className} src={src} alt="" loading="lazy" />
  ) : (
    <span className={className} aria-hidden="true" />
  )
}

/**
 * Galéria kariet. Karta je tlačidlo: otvorí rýchly náhľad z boku
 * (\`PeekProvider\`, \`Peek.tsx\`) a presunie doň fokus; po zatvorení sa fokus vráti na kartu.
 */
export function Gallery({ actions, items, labels, pluralLabel, statusLabels }: Props) {
  const peek = usePeek()
  const selection = useSelection()

  return (
    <ul className="kit-gallery" aria-label={pluralLabel}>
      {items.map((card) => {
        const status = card.status ? statusView(card.status, statusLabels) : undefined
        return (
          <li key={card.id} data-id={card.id} className="kit-gallery__item">
            <button
              type="button"
              className="kit-gallery-card"
              aria-pressed={peek?.current === card.id}
              onClick={(event) =>
                peek?.open({ id: card.id, summary: card, returnFocus: event.currentTarget })
              }
            >
              <Thumb src={card.image} className="kit-gallery-card__image" />
              <span className="kit-gallery-card__body">
                {card.category && (
                  <span className="kit-gallery-card__category">{card.category}</span>
                )}
                <span className="kit-gallery-card__title">{card.title}</span>
                {(status || card.date) && (
                  <span className="kit-gallery-card__meta">
                    {status && (
                      <StatusPill tone={status.tone} size="small">
                        {status.label}
                      </StatusPill>
                    )}
                    {card.date}
                  </span>
                )}
              </span>
            </button>
            {actions && selection && (
              <input
                type="checkbox"
                className="kit-gallery-card__select"
                aria-label={`${labels.select}: ${card.title}`}
                checked={Boolean(selection.selected.get(toDocId(card.id)))}
                onChange={() => selection.setSelection(toDocId(card.id))}
              />
            )}
            {actions && (
              <RowMenu
                {...actions}
                className="kit-gallery-card__menu"
                id={() => card.id}
                title={() => card.title}
                labels={labels}
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}
