/** Texty prázdnych stavov. Slovenské defaulty sú v `empty/labels.ts`. */
export type AdminKitEmptyLabels = {
  /** Prázdna kolekcia bez vlastného textu. */
  emptyTitle: string
  /** Tlačidlo nového záznamu bez vlastného textu. */
  create: string
  /** Nápoveda rýchlej skratky pred `N` (len so zapnutými rýchlymi skratkami). */
  shortcutHint: string
  /** `{query}` = hľadaný text. */
  noResultsQuery: string
  /** Bez hľadaného textu, len filter. */
  noResultsFilter: string
  /** Pod nadpisom pri hľadaní. */
  noResultsText: string
  /** Pod nadpisom pri filtri bez hľadania. */
  noResultsFilterText: string
  clearFilter: string
  clearSearch: string
  searchEverywhere: string
}

/** Texty jednej kolekcie (celé vety, nie šablóny — slovenčina skloňuje). */
export type AdminKitEmptyCollection = {
  /** Nadpis prázdnej kolekcie, napr. „Zatiaľ tu nie sú žiadni tréneri“. */
  title?: string
  /** Veta pod nadpisom (ak ju zoznam nemá v popise kolekcie). */
  text?: string
  /** Tlačidlo, napr. „Nový tréner“. */
  create?: string
}

export type AdminKitEmptyOptions = {
  labels?: Partial<AdminKitEmptyLabels>
  collections?: Record<string, AdminKitEmptyCollection>
}

/** Props `EmptyState` z pluginu (`clientProps.kit`). */
export type EmptyStateKitProps = {
  labels: AdminKitEmptyLabels
  collection: AdminKitEmptyCollection
}
