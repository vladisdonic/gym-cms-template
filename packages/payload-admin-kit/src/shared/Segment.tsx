'use client'

import { type KeyboardEvent, type ReactNode, useRef } from 'react'

export type SegmentOption<T extends string> = { value: T; label: ReactNode }

/**
 * Prepínač zobrazenia: radiogroup s presúvaným `tabIndex`,
 * šípky menia voľbu. Galéria / Tabuľka v zoznamoch kitu, projekt ho môže použiť pre vlastné
 * zobrazenia (napr. Týždeň / Tabuľka v rozvrhu).
 */
export function Segment<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /** `aria-label` skupiny */
  label: string
  options: ReadonlyArray<SegmentOption<T>>
  value: T
  onChange: (value: T) => void
}) {
  const radios = useRef<Array<HTMLButtonElement | null>>([])

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (index + step + options.length) % options.length
    onChange(options[next].value)
    radios.current[next]?.focus()
  }

  return (
    <div className="kit-segment" role="radiogroup" aria-label={label}>
      {options.map((option, i) => (
        <button
          key={option.value}
          ref={(el) => {
            radios.current[i] = el
          }}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          tabIndex={value === option.value ? 0 : -1}
          className="kit-segment__item"
          onClick={() => onChange(option.value)}
          onKeyDown={(event) => onKey(event, i)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
