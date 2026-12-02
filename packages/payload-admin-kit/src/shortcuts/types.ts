/** Texty klávesových skratiek. Slovenské defaulty sú v `shortcuts/labels.ts`. */
export type AdminKitShortcutsLabels = {
  /** Nadpis a `aria-label` prehľadu skratiek. */
  dialog: string
  close: string
  groupEverywhere: string
  groupDocument: string
  groupPalette: string
  groupQuick: string
  search: string
  save: string
  writing: string
  publish: string
  move: string
  open: string
  newWindow: string
  /** `N` — nový záznam v sekcii, kde práve som. */
  newRecord: string
  /** Prepínač rýchlych skratiek jedným písmenom. */
  quick: string
  /** Vysvetlenie pod prepínačom; `{mod}` = ⌘ / Ctrl. */
  quickHint: string
  /** Nápoveda po stlačení G. */
  pending: string
  /** Hláška po skoku: `{label}` = cieľ, `{keys}` = skratka. */
  jumped: string
}

export type AdminKitShortcutsOptions = {
  /**
   * Skoky `G` + písmeno: kľúč je slug kolekcie alebo globalu, prípadne `home` (Prehľad),
   * hodnota jedno písmeno `a`–`z`. Poradie je poradie v prehľade skratiek.
   */
  goTo?: Record<string, string>
  labels?: Partial<AdminKitShortcutsLabels>
}
