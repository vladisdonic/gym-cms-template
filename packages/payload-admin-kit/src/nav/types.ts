import type { KitIconName } from './icons'

export type { KitIconName } from './icons'

/** Texty bočného panela. Slovenské defaulty sú v `nav/labels.ts`. */
export type AdminKitNavLabels = {
  /** Odkaz na nástenku (prehľad). */
  home: string
  /** Pole hľadania (paleta príkazov, A3). */
  search: string
  /** `aria-label` hlavnej navigácie. */
  navigation: string
  /** Odkaz na účet prihláseného používateľa. */
  account: string
  logout: string
  /** Odkaz na web v pätičke panela, ak je nastavená adresa webu. */
  site: string
  /** `aria-label` tlačidla „⋯“ pri používateľovi (menu Môj účet / Odhlásiť sa). */
  accountMenu: string
}

/**
 * Priečinok: skupina (`admin.group`) zobrazená ako jedna zbaliteľná položka s počtom,
 * napr. „Stránky“ so všetkými globalmi.
 */
export type AdminKitNavFolder = {
  icon?: KitIconName
  /** Skupina, do ktorej priečinok patrí. Bez nej je to samostatná sekcia bez nadpisu. */
  in?: string
  /** Otvorený aj vtedy, keď v ňom nie je aktívna položka. */
  open?: boolean
}

export type AdminKitNavOptions = {
  /** Ikona položky podľa slugu kolekcie alebo globalu. Bez ikony sa ukáže `folder`. */
  icons?: Record<string, KitIconName>
  /** Poradie položiek v rámci skupiny (slugy). Ostatné nasledujú v poradí configu. */
  order?: string[]
  /** Skupiny zobrazené ako priečinok (kľúč = názov skupiny z `admin.group`). */
  folders?: Record<string, AdminKitNavFolder>
  /** Slugy položiek v pätičke nad používateľom (napr. nastavenia webu, používatelia). */
  footer?: string[]
  /** Kolekcie bez počtu záznamov (napr. médiá). */
  hideCounts?: string[]
  /**
   * Pole hľadania s `⌘K` nad navigáciou. Zapni, až keď admin má paletu príkazov (A3),
   * ktorá počúva udalosť `kit:command-open`; predvolene skryté, aby nebolo mŕtve tlačidlo.
   */
  search?: boolean
  /**
   * Adresa webu pre odkaz „Zobraziť web“ v pätičke panela. Predvolene
   * `dashboard.siteUrl`; `false` = bez odkazu.
   */
  siteUrl?: string | false
  /**
   * Pole s rolou používateľa (select v auth kolekcii), ktorého popisok sa ukáže pod menom
   * v pätičke. Predvolene `role`; bez poľa sa ukáže e-mail.
   */
  roleField?: string
  labels?: Partial<AdminKitNavLabels>
}
