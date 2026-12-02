/**
 * Trasy na mapke. Súradnice sú vo `viewBox="0 0 850 1000"` mapky
 * a patria k ilustrácii — v CMS (`directions`) sú len texty krokov a názvy záložiek.
 */
export const ROUTE_IDS = ['mhd', 'peso', 'auto'] as const

export type RouteId = (typeof ROUTE_IDS)[number]

export type RouteShape = {
  /** Červená trasa `.route` (kreslí sa cez `pathLength=1`) a jej žiara `.route-glow`. */
  d: string
  /** Prerušovaný úsek pešo od auta ku vchodu `.route-walk` (len Autom). */
  walk?: string
  /** Dráha bodky `.route-dot` pre `<animateMotion>` (Autom = trasa + úsek pešo). */
  motion: string
  /** Trvanie jedného kola bodky. */
  dur: string
}

// Spoločný koniec MHD a Pešo: od zastávky popri Shelli cez vstup pešo ku vchodu.
const FROM_STOP =
  'L610.8 360 C594 352.8 573 344.4 553.2 348 L529.2 384 L528 414 L420 353.4 L398.4 390'

const MHD = `M607.2 198 ${FROM_STOP}`
const PESO = `M604.8 -3 L607.2 198 ${FROM_STOP}`
const AUTO =
  'M489 1014 C474 948 457.2 888 447 840 C435 792 414 763.2 379.2 740.4 L367.2 733.2 L498 463.2 C507 450 520.8 450 526.8 459'
const AUTO_WALK = 'M526.8 459 L529.2 415.2 L420 353.4 L398.4 390'

export const ROUTES: Record<RouteId, RouteShape> = {
  mhd: { d: MHD, motion: MHD, dur: '3.8s' },
  peso: { d: PESO, motion: PESO, dur: '4.6s' },
  auto: {
    d: AUTO,
    walk: AUTO_WALK,
    motion: `${AUTO} ${AUTO_WALK.replace(/^M526\.8 459 /, '')}`,
    dur: '5s',
  },
}

/** Oneskorenie animácie kroku `rise` (návrh `0.15 + i·0.12 s`). */
export const stepDelay = (i: number) => `${(0.15 + i * 0.12).toFixed(2)}s`

/** Číslo kroku „01“. */
export const stepNo = (i: number) => String(i + 1).padStart(2, '0')
