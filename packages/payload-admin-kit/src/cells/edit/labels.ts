/** Texty úprav v bunke. Slovenské defaulty; projekt ich mení cez `list.labels.edit`. */
export type EditLabels = {
  /** Záložný text chyby, keď server nevráti vlastný. */
  saveError: string
  /** Zmena nešla na web (rozpísaný koncept). */
  savedDraft: string
  /** Možnosť „bez hodnoty“ pri nepovinnom poli. */
  none: string
  search: string
  noResults: string
  loading: string
  /** Vymazať dátum. */
  clear: string
  /** Popis tlačidla bunky pre čítačky: „Zmeniť: Tréner“. */
  change: string
  /** Textové pole v peeku ukladá len Enter. */
  enterToSave: string
}

export const defaultEditLabels: EditLabels = {
  saveError: 'Zmenu sa nepodarilo uložiť.',
  savedDraft: 'Uložené do konceptu. Na web sa zmena dostane po publikovaní.',
  none: 'Bez hodnoty',
  search: 'Hľadať…',
  noResults: 'Nič sa nenašlo',
  loading: 'Načítavam…',
  clear: 'Vymazať',
  change: 'Zmeniť',
  enterToSave: 'Enter uloží, Esc zruší',
}
