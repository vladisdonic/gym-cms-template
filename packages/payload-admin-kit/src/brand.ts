import type { AdminKitBrand } from './types'

/** Doména bez protokolu a koncového lomítka (`{{domain}}/` v prefixe URL poľa). */
export const normalizeDomain = (domain: string): string =>
  domain
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .replace(/\/+$/, '')

export const resolveBrand = (brand: AdminKitBrand): AdminKitBrand =>
  brand.domain === undefined ? brand : { ...brand, domain: normalizeDomain(brand.domain) }
