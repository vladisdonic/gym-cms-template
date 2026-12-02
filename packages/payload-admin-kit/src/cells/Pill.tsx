import { initials } from '../shared/text'
import type { PillColor, StatusTone } from './types'

/** Štítok. Farby v `styles/list.css`. */
export function Pill({ color = 'gray', children }: { color?: PillColor; children: string }) {
  return <span className={`kit-pill kit-pill--${color}`}>{children}</span>
}

/** Štítok stavu s bodkou (Publikované / Koncept / Naplánované). */
export function StatusPill({
  tone,
  children,
  size,
}: {
  tone: StatusTone
  children: string
  /** `small` = 20 px v karte galérie */
  size?: 'small'
}) {
  return (
    <span
      className={`kit-status-pill kit-status-pill--${tone}${size ? ' kit-status-pill--small' : ''}`}
    >
      <span className="kit-status-pill__dot" aria-hidden="true" />
      {children}
    </span>
  )
}

/** Avatar 20 px: fotka, inak iniciály na `--inverse`. Meno je vedľa, preto `alt=""`. */
export function Avatar({ name, src }: { name: string; src?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie
    return <img className="kit-avatar" src={src} alt="" width={20} height={20} loading="lazy" />
  }
  return (
    <span className="kit-avatar" aria-hidden="true">
      {initials(name)}
    </span>
  )
}

export function Person({ name, src }: { name: string; src?: string }) {
  return (
    <span className="kit-person">
      <Avatar name={name} src={src} />
      <span className="kit-person__name">{name}</span>
    </span>
  )
}
