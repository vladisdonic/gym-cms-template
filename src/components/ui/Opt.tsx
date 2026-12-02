import React from 'react'

type Props = {
  on: boolean
  className?: string
  children: React.ReactNode
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children' | 'aria-pressed'>

/** Prepínač `.opt` (kvíz, filtre rozvrhu, taby mapky): `.is-on` + `aria-pressed`. */
export function Opt({ on, className, children, type = 'button', ...rest }: Props) {
  const cls = ['opt', on && 'is-on', className].filter(Boolean).join(' ')
  return (
    <button type={type} className={cls} aria-pressed={on} {...rest}>
      {children}
    </button>
  )
}
