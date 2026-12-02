import type { RootLivePreviewConfig } from 'payload'

import { defaultLivePreviewLabels } from './labels'
import type {
  AdminKitBreakpoint,
  AdminKitLivePreviewLabels,
  AdminKitLivePreviewOptions,
} from './types'

/** Počítač / tablet / mobil podľa boardu (šírka webu na skutočnom zariadení). */
export const defaultBreakpoints = (
  labels: AdminKitLivePreviewLabels = defaultLivePreviewLabels,
): AdminKitBreakpoint[] => [
  { name: 'desktop', label: labels.desktop, width: 1440, height: 900 },
  { name: 'tablet', label: labels.tablet, width: 768, height: 1024 },
  { name: 'mobile', label: labels.mobile, width: 390, height: 844 },
]

export const resolveLivePreviewLabels = (
  labels?: Partial<AdminKitLivePreviewLabels>,
): AdminKitLivePreviewLabels => ({ ...defaultLivePreviewLabels, ...labels })

/**
 * `admin.livePreview` Payloadu z options kitu: zoznam kolekcií a globalov, breakpointy a URL
 * funkcia, ktorá dostane slug kolekcie alebo globalu namiesto celých configov.
 */
export const livePreview = (options: AdminKitLivePreviewOptions): RootLivePreviewConfig => {
  const labels = resolveLivePreviewLabels(options.labels)
  return {
    collections: options.collections ?? [],
    globals: options.globals ?? [],
    breakpoints: options.breakpoints ?? defaultBreakpoints(labels),
    url: ({ collectionConfig, data, globalConfig }) =>
      options.url({
        collection: collectionConfig?.slug,
        global: globalConfig?.slug,
        data: data ?? {},
      }) ?? null,
  }
}

export type DeviceKind = 'desktop' | 'tablet' | 'mobile'

/** Ikona zariadenia: podľa názvu breakpointu, inak podľa šírky. */
export const deviceKind = ({
  name,
  width,
}: Pick<AdminKitBreakpoint, 'name' | 'width'>): DeviceKind => {
  if (name === 'desktop' || name === 'tablet' || name === 'mobile') return name
  if (width >= 1024) return 'desktop'
  return width >= 600 ? 'tablet' : 'mobile'
}

/**
 * Zariadenie v ráme: web sa vykreslí v skutočnej šírke breakpointu a zmenší sa, aby sa zmestil
 * do plochy (nikdy sa nezväčší). Výška vyplní plochu, preto sa delí mierkou.
 */
export const fitDevice = (
  stage: { width: number; height: number },
  deviceWidth: number,
): { width: number; height: number; scale: number } => {
  const scale = stage.width > 0 && deviceWidth > 0 ? Math.min(1, stage.width / deviceWidth) : 1
  return { width: deviceWidth, height: Math.max(0, stage.height) / scale, scale }
}

/**
 * Adresa v lište: doména, cesta a query zvlášť.
 * Bez protokolu. Neplatná adresa sa vráti celá ako cesta, aby lišta nikdy nespadla.
 */
export const displayUrl = (
  url: string | undefined,
): { host: string; path: string; query: string } => {
  if (!url) return { host: '', path: '', query: '' }
  try {
    const parsed = new URL(url)
    return { host: parsed.host, path: parsed.pathname, query: parsed.search }
  } catch {
    return { host: '', path: url, query: '' }
  }
}

/** Rozmer zariadenia vedľa prepínača: počítač má výšku podľa plochy („1440 × auto“). */
export const deviceSize = (
  { width, height }: Pick<AdminKitBreakpoint, 'width' | 'height'>,
  kind: DeviceKind,
  auto: string,
): string => `${width} × ${kind === 'desktop' ? auto : height}`
