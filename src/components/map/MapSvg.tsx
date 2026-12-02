import React, { useId } from 'react'

// Ilustračná mapka areálu [Budova], prepis SVG 1:1.
// Popisky ulíc a budov patria k ilustrácii (ako súradnice), preto nie sú v CMS ani v copy.ts.

/** Budovy s hatch výplňou (r. 30). */
const BUILDINGS = [
  'M12 132 L93 180 L66 228 L123 258 L133.2 237 L226.8 289.2 L213 313.2 L232.8 324 L106.8 538.2 L12 483 Z',
  'M390 -3 L486 -3 L498 90 L412.8 126 Z',
  'M93 142.8 L289.8 250.8 L277.2 270 L81.6 157.8 Z',
  'M162 690 L231 729 L255 768 L222 823.2 L111 762 Z',
  'M294 756 L333 777 L273 874.2 L238.8 853.2 Z',
  'M369 820.8 L406.8 843 L354 928.2 L318 906 Z',
  'M84 816 L196.8 880.8 L147 948 L36 880.8 Z',
  'M739.2 691.2 L763.2 702 L757.2 717 L735 709.2 Z',
  'M684 123 L697.2 123 L699 154.8 L685.2 154.8 Z',
]

/** Cesty (r. 32–51): okraj `#2A2A27` šírky `w`, asfalt `#1D1D1B` šírky `w − 4`, stredová čiara. */
const ROADS: { d: string; w: number; centerLine?: true }[] = [
  {
    d: 'M603 -6 C607.2 180 609 336 615 456 C621 576 636 678 666 774 C690 852 732 936 774 1008',
    w: 33.2,
    centerLine: true,
  },
  {
    d: 'M648 -6 C652.2 180 658.2 336 664.2 456 C672 576 682.2 678 709.2 774 C730.2 852 775.2 936 823.2 1008',
    w: 33.2,
    centerLine: true,
  },
  {
    d: 'M-6 526.8 L144 606 C240 660 336 708 384 738 C420 762 433.2 792 445.2 840 C457.2 888 474 948 489 1008',
    w: 28.4,
    centerLine: true,
  },
  { d: 'M414 1014 C456 993 516 967.2 624 918 C654 900 672 864 675 810', w: 26, centerLine: true },
  { d: 'M139.2 631.2 L12 858', w: 20 },
  { d: 'M-6 57 L144 136.8 C174 142.8 198 136.8 228 105 L312 -6', w: 18.8 },
  { d: 'M696 477 L846 684', w: 15.2 },
  {
    d: 'M585 120 C558 157.2 498 180 480 228 C469.2 264 463.2 309 480 328.8 C504 345.6 558 340.8 586.8 367.2 C600 379.2 607.2 400.8 612 423',
    w: 18.8,
  },
]

/** Areálové cesty (r. 52–57): okraj `#262624` 12, asfalt `#191918` 9. */
const SERVICE_ROADS = [
  'M139.2 561 L294 282 L528 414 L538.2 474',
  'M363.6 728.4 L498 463.2 C510 447 537 451.2 538.2 474',
  'M139.2 561 L300 646.8 C313.2 660 309.6 690 303 708',
]

type Label = {
  x: number
  y: number
  text: string
  cls?: string
  anchor: 'start' | 'middle' | 'end'
  rotate?: number
}

/** Popisky (r. 63–76). */
const LABELS: Label[] = [
  { x: 656.4, y: 150, text: 'HLAVNÁ', cls: 'map-road', anchor: 'middle', rotate: 87 },
  { x: 690, y: 612, text: 'HLAVNÁ', cls: 'map-road', anchor: 'middle', rotate: 76 },
  { x: 198, y: 630, text: 'ULICA', cls: 'map-road', anchor: 'middle', rotate: 29 },
  { x: 456, y: 912, text: 'ULICA', cls: 'map-road', anchor: 'middle', rotate: 74 },
  { x: 558, y: 951, text: 'ULICA', cls: 'map-road', anchor: 'middle', rotate: -23 },
  { x: 282, y: 480, text: 'BUSINESS CENTER', cls: 'map-bld', anchor: 'middle', rotate: -60.5 },
  { x: 302.4, y: 492, text: 'ULICA', cls: 'map-bld', anchor: 'middle', rotate: -60.5 },
  { x: 456, y: 198, text: 'ORIENT. BOD', anchor: 'end' },
  { x: 690, y: 193.2, text: 'ZASTÁVKA', cls: 'map-l-hi', anchor: 'start' },
  { x: 690, y: 211.2, text: 'ULICA', cls: 'map-l-hi', anchor: 'start' },
  { x: 543, y: 384, text: 'VSTUP PEŠO', cls: 'map-l-hi', anchor: 'start' },
  { x: 348, y: 757.2, text: 'VJAZD AUTOM', cls: 'map-l-hi', anchor: 'end' },
  { x: 348, y: 775.2, text: 'PRI PREDAJNI', anchor: 'end' },
]

/** Ikony zastávky (B), Shellu (S) a vjazdu (A) (r. 77–79). */
const ICONS = [
  { cx: 607.2, cy: 198, r: 11, ty: 202, t: 'B' },
  { cx: 507, cy: 264, r: 9, ty: 268, t: 'S' },
  { cx: 367.2, cy: 733.2, r: 11, ty: 737.2, t: 'A' },
]

const W = 850
const H = 1000

/**
 * SVG mapky `viewBox="0 0 850 1000"`. `children` = vrstva trasy (vykreslí sa medzi ikony
 * a špendlík ako v návrhu). `id` vo `<defs>` sú cez `useId`, aby sa nebili s inými SVG.
 */
export function MapSvg({ label, children }: { label: string; children?: React.ReactNode }) {
  const uid = useId().replace(/[^\w-]/g, '')
  const id = (name: string) => `${uid}-${name}`
  const url = (name: string) => `url(#${id(name)})`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        <pattern
          id={id('hatch')}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(30)"
        >
          <path d="M0 0 L0 7" stroke="rgba(236,231,221,0.07)" strokeWidth="2" />
        </pattern>
        <pattern
          id={id('hatch-hi')}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(30)"
        >
          <path d="M0 0 L0 6" stroke="rgba(237,36,58,0.22)" strokeWidth="2" />
        </pattern>
        <radialGradient id={id('vig')} cx="50%" cy="45%" r="70%">
          <stop offset="55%" stopColor="#0C0C0B" stopOpacity="0" />
          <stop offset="100%" stopColor="#0C0C0B" stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1F3A2E" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#1F3A2E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="#10100F" />
      <circle cx="372" cy="456" r="330" fill={url('glow')} />
      <g fill={url('hatch')} stroke="rgba(236,231,221,0.13)" strokeWidth="1">
        {BUILDINGS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {ROADS.map((r) => (
          <path key={`o${r.d}`} d={r.d} stroke="#2A2A27" strokeWidth={r.w} />
        ))}
        {ROADS.map((r) => (
          <path key={`i${r.d}`} d={r.d} stroke="#1D1D1B" strokeWidth={+(r.w - 4).toFixed(1)} />
        ))}
        {ROADS.filter((r) => r.centerLine).map((r) => (
          <path
            key={`c${r.d}`}
            d={r.d}
            stroke="rgba(236,231,221,0.22)"
            strokeWidth="1"
            strokeDasharray="8 10"
          />
        ))}
        {SERVICE_ROADS.map((d) => (
          <path key={`o${d}`} d={d} stroke="#262624" strokeWidth="12" />
        ))}
        {SERVICE_ROADS.map((d) => (
          <path key={`i${d}`} d={d} stroke="#191918" strokeWidth="9" />
        ))}
      </g>
      {/* Orientačný bod, [Budova] (zvýraznená) a budova gymu. */}
      <path
        d="M468 205.8 L550.8 226.8 L543 256.8 L522 279.6 L531.6 319.2 L477.6 309 L483.6 258 L462 240 Z"
        fill={url('hatch')}
        stroke="rgba(236,231,221,0.3)"
        strokeWidth="1.2"
      />
      <path
        d="M312 339.6 L481.8 435 L363 643.2 L193.8 547.2 Z"
        fill={url('hatch-hi')}
        stroke="rgba(236,231,221,0.7)"
        strokeWidth="1.6"
      />
      <path
        d="M364.2 409.2 L402 429.6 L340.2 538.2 L291.6 532.8 Z"
        fill="#10100F"
        stroke="rgba(236,231,221,0.3)"
        strokeWidth="1"
      />
      <rect width={W} height={H} fill={url('vig')} />
      {LABELS.map((l) => (
        <text
          key={`${l.x} ${l.y}`}
          x={l.x}
          y={l.y}
          className={l.cls ? `map-l ${l.cls}` : 'map-l'}
          textAnchor={l.anchor}
          transform={l.rotate === undefined ? undefined : `rotate(${l.rotate} ${l.x} ${l.y})`}
        >
          {l.text}
        </text>
      ))}
      <text x="576" y="475.2" className="map-p" textAnchor="middle">
        P
      </text>
      {ICONS.map((i) => (
        <g key={i.t} className="map-ico">
          <circle cx={i.cx} cy={i.cy} r={i.r} />
          <text x={i.cx} y={i.ty} textAnchor="middle" className="map-ico-t">
            {i.t}
          </text>
        </g>
      ))}
      {children}
      <circle cx="398.4" cy="390" r="12" className="pin-pulse" />
      <circle cx="398.4" cy="390" r="8" className="pin" />
      <circle cx="398.4" cy="390" r="3" fill="#10100F" />
      <text x="384" y="366" className="map-l map-l-red" textAnchor="end">
        GYM STARTER
      </text>
      <text x="384" y="384" className="map-l map-l-red2" textAnchor="end">
        VCHOD
      </text>
      <g transform="translate(46 50)" aria-hidden="true">
        <circle r="22" fill="#10100F" stroke="rgba(236,231,221,0.3)" />
        <path d="M0 -14 L6 4 L0 0 L-6 4 Z" fill="rgba(236,231,221,0.75)" />
        <text y="42" textAnchor="middle" className="map-l">
          S
        </text>
      </g>
    </svg>
  )
}
