import React from 'react'

/** Strana forest glow: `r` = vpravo hore, `l` = vľavo, `none` = len `--ink`. */
export type Glow = 'r' | 'l' | 'none'

type Props = {
  glow: Glow
  className?: string
  children?: React.ReactNode
} & Omit<React.HTMLAttributes<HTMLElement>, 'className' | 'children'>

/**
 * Sekcia stránky — priame dieťa `.gg` / `<main>` s nepriehľadným pozadím (3.5).
 * Strana glow je explicitná podľa (návrh ju striedal cez `sc-if` a `:nth-of-type`).
 */
export function Section({ glow, className, children, ...rest }: Props) {
  const cls = [glow !== 'none' && `glow-${glow}`, className].filter(Boolean).join(' ')
  return (
    <section className={cls || undefined} {...rest}>
      {children}
    </section>
  )
}
