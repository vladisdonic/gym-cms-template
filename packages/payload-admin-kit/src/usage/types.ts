import type { Block } from 'payload'

/** „Použité na webe“: options a texty. */
export type AdminKitUsageOptions = {
  /** Kolekcie, pri ktorých panel ukáže, kde sa záznam používa (napr. `['media', 'trainers']`). */
  collections: string[]
  /**
   * Kolekcie, ktorých nálezy sa zlúčia do jedného riadku s počtom a odkazom na filtrovaný
   * zoznam (napr. termíny rozvrhu trénera).
   */
  group?: UsageGroup[]
  /** Bloky v richTexte (rovnaký zoznam ako v `BlocksFeature`), aby sa našli aj tam. */
  richTextBlocks?: Block[]
  labels?: Partial<AdminKitUsageLabels>
}

/** Zlúčená kolekcia: slug, alebo slug s vlastným názvom riadku („Termíny rozvrhu“). */
export type UsageGroup = string | { collection: string; label: string }

export type AdminKitUsageLabels = {
  /** Nadpis zoznamu; za ním „· N“. */
  title: string
  empty: string
  error: string
}

/** Riadok odpovede endpointu `GET /api/kit-usage/:collection/:id`. */
export type UsageItem = {
  /** Dokument, globál, alebo zlúčené nálezy jednej kolekcie (`count`). */
  kind: 'doc' | 'global' | 'group'
  title: string
  /** Kde v zázname („Úvodná fotka“, „Galéria“); pri skupine prázdne. */
  where: string[]
  href: string
  count?: number
}

export type UsageResponse = { total: number; items: UsageItem[] }

/** `kit` props komponentu `UsageList`. */
export type UsageListKitProps = { labels?: Partial<AdminKitUsageLabels> }
