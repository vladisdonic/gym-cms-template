'use client'

import { useId, useState } from 'react'

import { MediaFocal } from '../media/MediaFocal'
import { focalText } from '../media/model'
import { formatPosition, parsePositionValue } from './model'
import type { PositionLabels } from './types'

/** Značka „Na stred“: nikdy sa nezhoduje s hodnotou poľa. */
const RESET = '\u0000reset'

type Props = {
  src: string
  /** Hodnota `object-position` („62% 38%“); prázdna = stred. */
  value: unknown
  onChange: (value: string | null) => void
  readOnly?: boolean
  labels: PositionLabels
}

/**
 * Výrez fotky klikom: obrázok s bodom, klik alebo
 * ťahanie ho presunie, šípky po 1 % (Shift 10 %). Riadený props → použije ho pole `position`
 * aj „Upraviť výrez“ pri titulnej fotke. Zmena hodnoty zvonka (text v poli, „Na stred“)
 * presunie bod; vlastný zápis bod nepremontuje (fokus na bode ostane).
 */
export function PositionPicker({ src, value, onChange, readOnly, labels }: Props) {
  const hintId = useId()
  // `own` = posledný zápis z bodu, kým ho formulár nevráti; `version` premontuje bod.
  const [sync, setSync] = useState<{ seen: unknown; own: string | null; version: number }>({
    seen: value,
    own: null,
    version: 0,
  })
  const point = parsePositionValue(value)

  // Hodnota prišla zvonka (text v poli, „Na stred“) → nový bod; vlastný zápis bod nechá
  // (fokus na bode ostane). Po návrate vlastného zápisu sa značka zmaže, takže rovnaký text
  // napísaný neskôr ručne bod znova nastaví. Úprava stavu počas renderu, bez efektu.
  if (value !== sync.seen) {
    const external = (value ?? null) !== sync.own
    setSync({ seen: value, own: null, version: external ? sync.version + 1 : sync.version })
  }

  const commit = (x: number, y: number) => {
    const next = formatPosition({ x, y })
    setSync((s) => ({ ...s, own: next }))
    onChange(next)
  }

  const hasValue = typeof value === 'string' && value.trim() !== ''

  return (
    <div
      className="kit-position"
      data-readonly={readOnly || undefined}
      // Prerušené ťahanie (na dotyku zvislý posun stránky) bod neuloží → vráti sa na hodnotu.
      onPointerCancelCapture={() => setSync((s) => ({ ...s, version: s.version + 1 }))}
    >
      {readOnly ? (
        <span className="kit-media-focal">
          {/* eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie */}
          <img className="kit-media-focal__image" src={src} alt="" />
          <span
            className="kit-position__dot"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            aria-hidden="true"
          />
        </span>
      ) : (
        <MediaFocal
          key={`${src}:${sync.version}`}
          src={src}
          initial={point}
          label={labels.label}
          valueText={(x, y) => focalText(labels.value, x, y)}
          describedBy={hintId}
          onCommit={commit}
        />
      )}
      <div className="kit-position__foot">
        <span id={hintId} className="kit-position__hint">
          {labels.hint}
        </span>
        {!readOnly && hasValue && (
          <button
            type="button"
            className="kit-position__reset"
            onClick={() => {
              // Nie vlastný zápis bodu → po zmene hodnoty sa bod premontuje na stred.
              setSync((s) => ({ ...s, own: RESET }))
              onChange(null)
            }}
          >
            {labels.reset}
          </button>
        )}
      </div>
    </div>
  )
}
