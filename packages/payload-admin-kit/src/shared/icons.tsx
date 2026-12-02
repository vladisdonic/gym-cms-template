import type { ReactNode } from 'react'

/**
 * Ikony kitu (farba z `currentColor`, ťah 1,5 px v ľubovoľnej veľkosti — `vector-effect`
 * v nav.css). Ikony z návrhov sú v mriežke 16 × 16,
 * staršie (A1) v mriežke 24 × 24; `KitIcon` ich vykreslí do rovnakého rámu.
 * Jediná sada ikon kitu: navigácia, paleta, prehľad, živý náhľad, publikovanie,
 * prihlásenie. Nové ikony patria sem, nie ako vpísané <svg> do komponentov.
 * Projekt ich priraďuje kolekciám a globalom cez `nav.icons` (slug → názov).
 */
const ICONS_16 = {
  home: <path d="M2.5 7 8 2.5 13.5 7v6.5h-4v-4h-3v4h-4z" />,
  doc: (
    <>
      <path d="M4 1.75h5L12.25 5v9.25H4z" />
      <path d="M9 1.75V5h3.25" />
    </>
  ),
  article: (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M5 6h6M5 8.5h6M5 11h3.5" />
    </>
  ),
  image: (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <circle cx="6" cy="6.5" r="1.25" />
      <path d="m2.5 12 3.5-3 2.5 2 2-1.5 3 2.5" />
    </>
  ),
  tag: (
    <>
      <path d="M2 2.75h5.25L13.5 9l-4.5 4.5L2.75 7.25z" />
      <circle cx="5.25" cy="5.5" r="1" />
    </>
  ),
  form: (
    <>
      <rect x="2.5" y="2" width="11" height="12" rx="2" />
      <path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h2.5" />
    </>
  ),
  menu: (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M2 5.5h12M2 10.5h12" />
    </>
  ),
  redirect: <path d="M2.5 5h9l-2.5-2.5M13.5 11h-9L7 13.5" />,
  users: (
    <>
      <circle cx="6" cy="5.5" r="2.5" />
      <path d="M1.75 13.5c.4-2.4 2.1-3.75 4.25-3.75s3.85 1.35 4.25 3.75" />
      <path d="M10.5 3.25a2.25 2.25 0 0 1 0 4.5M12 9.9c1.3.5 2 1.7 2.25 3.6" />
    </>
  ),
  sliders: (
    <>
      <path d="M2.5 4H9M12 4h1.5M2.5 12h1.5M7 12h6.5M2.5 8H5M8 8h5.5" />
      <circle cx="10.5" cy="4" r="1.5" />
      <circle cx="5.5" cy="12" r="1.5" />
      <circle cx="6.5" cy="8" r="1.5" />
    </>
  ),
  search: (
    <>
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </>
  ),
  plus: <path d="M8 3v10M3 8h10" />,
  chevron: <path d="m4 6 4 4 4-4" />,
  'chevron-right': <path d="m6 4 4 4-4 4" />,
  updown: <path d="m5 6 3-3 3 3M5 10l3 3 3-3" />,
  external: (
    <path d="M6 3H3.5A1.5 1.5 0 0 0 2 4.5v8A1.5 1.5 0 0 0 3.5 14h8a1.5 1.5 0 0 0 1.5-1.5V10M9 2h5v5M14 2 7.5 8.5" />
  ),
  upload: (
    <path d="M8 10.5V2.5M5 5.5l3-3 3 3M2.5 10.5v2a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-2" />
  ),
  moon: <path d="M13.5 9.5A5.5 5.5 0 1 1 6.5 2.5a4.5 4.5 0 0 0 7 7z" />,
  keyboard: (
    <>
      <rect x="1.5" y="4" width="13" height="8" rx="1.5" />
      <path d="M4.5 6.75h.01M7 6.75h.01M9.5 6.75h.01M12 6.75h.01M5.5 9.5h5" />
    </>
  ),
  split: (
    <>
      <rect x="2" y="2.75" width="12" height="10.5" rx="1.5" />
      <path d="M9.5 2.75v10.5" />
    </>
  ),
  eye: (
    <>
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" />
      <circle cx="8" cy="8" r="2" />
    </>
  ),
  'eye-off': (
    <>
      <path d="M6.2 4A6.6 6.6 0 0 1 8 3.5C12 3.5 14.5 8 14.5 8a12 12 0 0 1-1.9 2.5M4.2 5.2A11.5 11.5 0 0 0 1.5 8S4 12.5 8 12.5a6.4 6.4 0 0 0 3-.7" />
      <path d="M6.6 6.6a2 2 0 0 0 2.8 2.8M2 2l12 12" />
    </>
  ),
  history: (
    <>
      <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9L2.5 5.7" />
      <path d="M2.5 2.5v3.2h3.2M8 5v3.25l2 1.25" />
    </>
  ),
  alert: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5M8 11h.01" />
    </>
  ),
  warning: (
    <>
      <path d="M8 2 14.5 13.5h-13z" />
      <path d="M8 6.5v3M8 11.75h.01" />
    </>
  ),
  offline: (
    <path d="M2 2l12 12M5.5 8.5a4 4 0 0 1 5 0M3 6a7.5 7.5 0 0 1 3-1.6M13 6a7.5 7.5 0 0 0-3.2-1.7M8 12h.01" />
  ),
  lock: (
    <>
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </>
  ),
  refresh: (
    <>
      <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9l1.6 1.6" />
      <path d="M13.5 2.5v3.2h-3.2" />
    </>
  ),
  desktop: (
    <>
      <rect x="1.75" y="2.5" width="12.5" height="8.5" rx="1.5" />
      <path d="M5.5 14h5M8 11v3" />
    </>
  ),
  tablet: (
    <>
      <rect x="3" y="1.75" width="10" height="12.5" rx="1.75" />
      <path d="M7 12h2" />
    </>
  ),
  mobile: (
    <>
      <rect x="4.5" y="1.75" width="7" height="12.5" rx="1.75" />
      <path d="M7.25 12h1.5" />
    </>
  ),
  dots: (
    <>
      <circle className="kit-i__dot" cx="3.5" cy="8" r="1.2" />
      <circle className="kit-i__dot" cx="8" cy="8" r="1.2" />
      <circle className="kit-i__dot" cx="12.5" cy="8" r="1.2" />
    </>
  ),
} satisfies Record<string, ReactNode>

const ICONS_24 = {
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c.9-4 4-6.5 8-6.5s7.1 2.5 8 6.5" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  trophy: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8 21h8" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  money: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  logout: (
    <>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 17l-5-5 5-5M5 12h11" />
    </>
  ),
  folder: (
    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" />
  ),
} satisfies Record<string, ReactNode>

export type KitIconName = keyof typeof ICONS_16 | keyof typeof ICONS_24

export const KIT_ICON_NAMES = [...Object.keys(ICONS_16), ...Object.keys(ICONS_24)] as KitIconName[]

export function KitIcon({ name, className }: { name: KitIconName; className?: string }) {
  const small = name in ICONS_16
  return (
    <svg
      className={className ? `kit-i ${className}` : 'kit-i'}
      viewBox={small ? '0 0 16 16' : '0 0 24 24'}
      aria-hidden="true"
      focusable="false"
    >
      {small ? ICONS_16[name as keyof typeof ICONS_16] : ICONS_24[name as keyof typeof ICONS_24]}
    </svg>
  )
}
