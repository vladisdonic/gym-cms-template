import type { McpKitOptions } from '../types'

export type Routes = NonNullable<McpKitOptions['routes']>

/** Zhoda adresy webu: global, alebo kolekcia s hodnotou poľa z adresy (`slug = 'letny-kemp'`). */
export type RouteMatch =
  | { kind: 'global'; slug: string }
  | { kind: 'collection'; slug: string; field: string; value: string }

/** Cesta z adresy alebo cesty (`https://web.sk/blog/x?y#z` → `/blog/x`), bez lomky na konci. */
export const pathOf = (url: string): string | undefined => {
  let pathname: string
  try {
    pathname = new URL(url, 'http://localhost').pathname
  } catch {
    return undefined
  }
  let decoded = pathname
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    // Neplatné % v adrese: porovná sa nedekódovaná cesta.
  }
  return decoded.replace(/\/+$/, '') || '/'
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** `/blog/:slug` → regulárny výraz a názov poľa; vzor bez parametra sa ignoruje. */
const compile = (pattern: string): { re: RegExp; field: string } | undefined => {
  const trimmed = pattern.replace(/\/+$/, '')
  const match = /:([A-Za-z_]\w*)/.exec(trimmed)
  if (!match) return undefined
  const before = trimmed.slice(0, match.index)
  const after = trimmed.slice(match.index + match[0].length)
  return { re: new RegExp(`^${escape(before)}([^/]+)${escape(after)}$`), field: match[1] }
}

/** Všetky dokumenty, ktoré môžu stáť za adresou (spec 4.3: jedna adresa → zoznam). */
export const matchRoutes = (routes: Routes, url: string): RouteMatch[] => {
  const path = pathOf(url)
  if (!path) return []
  const out: RouteMatch[] = []
  for (const [slug, route] of Object.entries(routes.globals ?? {})) {
    if (route && pathOf(route) === path) out.push({ kind: 'global', slug })
  }
  for (const [slug, pattern] of Object.entries(routes.collections ?? {})) {
    const compiled = pattern ? compile(pattern) : undefined
    const hit = compiled?.re.exec(path)
    if (compiled && hit)
      out.push({ kind: 'collection', slug, field: compiled.field, value: hit[1] })
  }
  return out
}
