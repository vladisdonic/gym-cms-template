'use client'

import type { HTMLAttributes } from 'react'

import { useFormatKeys, useIsMac } from './client'
import { formatSteps } from './keys'

/**
 * Skratka ako jeden `<kbd>` podľa systému: `<Kbd keys="mod+k" />` → ⌘K na Macu, Ctrl+K inde.
 * Zápis kláves je v `shortcuts/keys.ts`.
 */
export function Kbd({ keys, ...props }: { keys: string } & HTMLAttributes<HTMLElement>) {
  const format = useFormatKeys()
  return <kbd {...props}>{format(keys)}</kbd>
}

/** Každý krok skratky ako samostatný `<kbd>` (`g c` → G, C; `mod+enter` → ⌘↵). */
export function KeySteps({ keys, className }: { keys: string; className?: string }) {
  const mac = useIsMac()
  return formatSteps(keys, mac).map((step, i) => (
    <kbd key={i} className={className}>
      {step}
    </kbd>
  ))
}
