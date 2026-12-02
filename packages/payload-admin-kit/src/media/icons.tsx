/** Ikony knižnice médií. */
const base = {
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const PlayIcon = () => (
  <svg width="9" height="9" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
    <path d="M2 1.2v7.6L8.5 5z" />
  </svg>
)

export const TargetIcon = () => (
  <svg {...base} width="13" height="13">
    <circle cx="8" cy="8" r="5.5" />
    <circle cx="8" cy="8" r="1.5" />
  </svg>
)

export const DownloadIcon = () => (
  <svg {...base} width="14" height="14">
    <path d="M8 2.5v8M5 7.5l3 3 3-3M2.5 10.5v2a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-2" />
  </svg>
)

export const UploadIcon = () => (
  <svg {...base} width="14" height="14">
    <path d="M8 10.5v-8M5 5.5l3-3 3 3M2.5 10.5v2a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-2" />
  </svg>
)
