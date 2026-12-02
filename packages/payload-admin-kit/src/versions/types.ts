/** Zoznam verzií: options pluginu `versions` a texty. */

export type AdminKitVersionsOptions = {
  /** Kolekcie s vlastným zoznamom verzií; predvolene všetky kolekcie s verziami. */
  collections?: string[]
  /** Časové pásmo dní a časov v zozname (predvolene pásmo servera). */
  timeZone?: string
  labels?: Partial<AdminKitVersionsLabels>
}

export type AdminKitVersionsLabels = {
  title: string
  /** Podnadpis s počtom uchovávaných verzií; `{count}` = `versions.maxPerDoc`. */
  kept: string
  today: string
  yesterday: string
  /** Najnovší koncept, novší ako verzia na webe (značka A). */
  current: string
  /** Publikovaná verzia (značka B pri tej, ktorá je na webe). */
  published: string
  /** Doplnok k verzii, ktorá je na webe. */
  live: string
  autosave: string
  draft: string
  /** Najstaršia verzia. */
  created: string
  /** Hlavné tlačidlo: porovnanie konceptu s webom. */
  compare: string
  /** Poznámka pod tlačidlom (obnovenie je v porovnaní). */
  restoreNote: string
  empty: string
}

/** Props server komponentu (`views.edit.versions` → `serverProps.kit`). */
export type VersionsKitProps = {
  timeZone?: string
  labels: AdminKitVersionsLabels
}
