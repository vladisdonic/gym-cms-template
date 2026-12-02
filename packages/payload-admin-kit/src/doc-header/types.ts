import type { AdminKitBrand } from '../types'

/** Texty hlavičky dokumentu. Slovenské defaulty sú v `doc-header/labels.ts`. */
export type AdminKitDocHeaderLabels = {
  /** `aria-label` navigácie drobčekov. */
  breadcrumbs: string
  /** `aria-label` ikony značky na začiatku drobčekov (vedie na Prehľad). */
  home: string
}

export type AdminKitDocHeaderOptions = {
  labels?: Partial<AdminKitDocHeaderLabels>
  /** Kolekcie a globaly, ktoré si nechajú hlavičku Payloadu (interné `payload-*` ju nemajú nikdy). */
  exclude?: string[]
}

/** Props `DocHeader` z pluginu (`clientProps.kit`). */
export type DocHeaderKitProps = {
  labels: AdminKitDocHeaderLabels
  brand: AdminKitBrand
}

/** Props `DocHeading` z pluginu (`clientProps.kit`). */
export type DocHeadingKitProps = {
  /** Nadpis len pre čítačky (upload kolekcie majú nad poľami kartu súboru). */
  srOnly?: boolean
}
