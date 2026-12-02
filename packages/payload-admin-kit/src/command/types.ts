import type { AdminKitQuickAction } from '../dashboard/types'

/** Texty palety príkazov. Slovenské defaulty sú v `command/labels.ts`. */
export type AdminKitCommandLabels = {
  /** `aria-label` okna palety. */
  dialog: string
  placeholder: string
  /** Skupina s prehľadom a zoznamami kolekcií. */
  goTo: string
  /** Skupina globalov. */
  globals: string
  /** Popiska globalu bez `admin.group`. */
  global: string
  actions: string
  /** Hlásenie pre čítačky počas hľadania. */
  searching: string
  /** Nič sa nenašlo; `{query}` = hľadaný text. */
  empty: string
  /** Počet výsledkov pre čítačky; `{count}` = počet. */
  results: string
  /** Záznam bez názvu. */
  untitled: string
  /** Odkaz na prehľad (predvolene rovnaký text ako v bočnom paneli). */
  home: string
  /** Príkaz „Prepnúť tmavý režim“. */
  toggleTheme: string
  /** Príkaz „Otvoriť web {domain}“; `{domain}` = `brand.domain` alebo adresa webu. */
  openSite: string
  /** `aria-label` tlačidla „esc“, ktoré paletu zatvorí. */
  close: string
  /** Nápovedy v päte palety; v `hintNewWindow` je `{keys}` = ⌘↵ / Ctrl+↵. */
  hintMove: string
  hintOpen: string
  hintNewWindow: string
  /** Skupina navrchu pre sekciu, kde práve som (10.10). */
  context: string
  /** Akcia „nový záznam“ v kolekcii bez vlastnej rýchlej akcie (popiska = názov kolekcie). */
  newRecord: string
  /** Príkaz, ktorý otvorí prehľad klávesových skratiek (10.10). */
  shortcuts: string
}

export type AdminKitCommandOptions = {
  /**
   * Kolekcie, v ktorých paleta hľadá záznamy (REST `where[useAsTitle][like]`). Predvolene
   * všetky viditeľné kolekcie s `admin.useAsTitle`.
   */
  collections?: string[]
  /**
   * Akcie v skupine „Akcie“ (rovnaký tvar ako rýchle akcie prehľadu). Predvolene
   * `dashboard.quickActions`.
   */
  actions?: AdminKitQuickAction[]
  /**
   * Texty akcie „nový záznam“ navrchu palety podľa kolekcie (`{ trainers: 'Nový tréner' }`).
   * Bez textu sa použije rýchla akcia s rovnakým cieľom, inak „Nový záznam“ s názvom kolekcie
   * (slovenčina sa nedá skloňovať automaticky).
   */
  newLabels?: Record<string, string>
  /** Počet záznamov z jednej kolekcie (predvolene 5). */
  limit?: number
  /** Oneskorenie hľadania po poslednom stlačení klávesu v ms (predvolene 200). */
  debounce?: number
  labels?: Partial<AdminKitCommandLabels>
}
