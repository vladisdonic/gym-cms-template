import type { ReactNode } from 'react'

/**
 * Provider (server komponent) s premennými šablóny: akcent a písmo nadpisov.
 * React 19 presunie `<style href precedence>` do `<head>` a zduplikované vynechá.
 */
export function ThemeStyle({ css, children }: { css: string; children?: ReactNode }) {
  return (
    <>
      <style href="kit-theme" precedence="high">
        {css}
      </style>
      {children}
    </>
  )
}
