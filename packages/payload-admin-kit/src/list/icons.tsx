/** Ikony zoznamov. */
const base = {
  width: 14,
  height: 14,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const GalleryIcon = () => (
  <svg {...base}>
    <rect x="2" y="2" width="5" height="5" rx="1" />
    <rect x="9" y="2" width="5" height="5" rx="1" />
    <rect x="2" y="9" width="5" height="5" rx="1" />
    <rect x="9" y="9" width="5" height="5" rx="1" />
  </svg>
)

export const TableIcon = () => (
  <svg {...base}>
    <rect x="2" y="2.5" width="12" height="11" rx="2" />
    <path d="M2 6.5h12M2 10h12M6.5 6.5v7" />
  </svg>
)

export const SortIcon = () => (
  <svg {...base}>
    <path d="M4.5 2.5v11M2.5 11.5l2 2 2-2M11.5 13.5v-11M9.5 4.5l2-2 2 2" />
  </svg>
)

export const ExpandIcon = () => (
  <svg {...base}>
    <path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" />
  </svg>
)

export const CloseIcon = () => (
  <svg {...base} strokeWidth={1.6}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </svg>
)

const filled = { viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': true } as const

/** „⋯“ menu riadku a záložky. */
export const MoreIcon = () => (
  <svg {...filled}>
    <circle cx="3.5" cy="8" r="1.25" />
    <circle cx="8" cy="8" r="1.25" />
    <circle cx="12.5" cy="8" r="1.25" />
  </svg>
)

/** Úchyt ručného poradia. */
export const GripIcon = () => (
  <svg {...filled}>
    <circle cx="6" cy="4" r="1.1" />
    <circle cx="10" cy="4" r="1.1" />
    <circle cx="6" cy="8" r="1.1" />
    <circle cx="10" cy="8" r="1.1" />
    <circle cx="6" cy="12" r="1.1" />
    <circle cx="10" cy="12" r="1.1" />
  </svg>
)

/** Rýchly náhľad z riadku. */
export const PeekIcon = () => (
  <svg {...base} strokeWidth={1.4}>
    <path d="M9.5 2.5h4v4M13.5 2.5 8.5 7.5M6.5 3.5h-3v9h9v-3" />
  </svg>
)
