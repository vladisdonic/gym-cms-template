import type { Payload, PayloadRequest, ServerProps, TypedUser } from 'payload'

import type { KitIconName } from '../nav/icons'

/** Texty prehľadu. Slovenské defaulty sú v `dashboard/labels.ts`. */
export type AdminKitDashboardLabels = {
  /** Pozdrav cez deň (10:00–17:59); za ním čiarka a krstné meno používateľa. */
  greeting: string
  /** Pozdrav ráno (4:00–9:59). */
  greetingMorning: string
  /** Pozdrav večer (od 18:00). */
  greetingEvening: string
  /** Veľké pole hľadania (otvorí paletu ⌘K), ak je zapnuté `nav.search`. */
  search: string
  /** Nadpis (pre čítačky) mriežky rýchlych akcií. */
  quickActions: string
  recent: string
  recentEmpty: string
  /** Nadpis karty `todo` („Čaká na teba“). */
  todo: string
  /** Typ záznamu pri globale v karte naposledy upravených. */
  global: string
  draft: string
  published: string
  /**
   * Text odkazu na web. Od R3 je odkaz v pätičke bočného panela (`nav.labels.site`),
   * prehľad ho nepoužíva; kľúč ostáva kvôli kompatibilite options.
   */
  openSite: string
  /** Relatívny čas do jednej minúty. */
  justNow: string
  /** Riadok stavu webu: „Web je online“ (admin a web bežia v jednej aplikácii). */
  online: string
  /** „posledné publikovanie {time}“, `{time}` = „pred 2 h“, „včera“, „12. 11.“. */
  lastPublished: string
  /** Odkaz v „Pokračovať v práci“, ktorý ukáže dlhší zoznam. */
  allEdited: string
  /** Odkaz späť na krátky zoznam. */
  fewerEdited: string
}

type QuickActionBase = {
  label: string
  description?: string
  /** Predvolene ikona kolekcie/globalu z `nav.icons`. */
  icon?: KitIconName
}

/** Karta „Rýchle akcie“: nový záznam, zoznam kolekcie alebo úprava globalu. */
export type AdminKitQuickAction = QuickActionBase &
  ({ collection: string; action?: 'create' | 'list' } | { global: string })

/** Projektový widget: server komponent z import mapy (cesta ako pri iných komponentoch). */
export type AdminKitDashboardWidget = {
  path: string
  serverProps?: Record<string, unknown>
}

/** Riadok karty „Čaká na teba“: počet záznamov kolekcie podľa `where` s odkazom na zoznam. */
export type AdminKitTodoItem = {
  collection: string
  /**
   * Filter počtu aj zoznamu, napr. `{ _status: { equals: 'draft' } }`. Funkcia dostane čas
   * vykreslenia (filtre podľa dátumu, napr. „končí do 14 dní“) a vyhodnotí sa pri každom načítaní.
   */
  where: Record<string, unknown> | ((now: Date) => Record<string, unknown>)
  label: string
  description?: string
  /** Farba počtu: `warn` (koncepty), `info`, `accent`, `neutral` (predvolene). */
  tone?: 'warn' | 'info' | 'accent' | 'neutral'
}

export type AdminKitRecentOptions = {
  collections?: string[]
  globals?: string[]
  /** Počet riadkov (predvolene 5). */
  limit?: number
}

export type AdminKitDashboardOptions = {
  quickActions?: AdminKitQuickAction[]
  /** Karta „Naposledy upravené“; `false` = bez karty. */
  recent?: AdminKitRecentOptions | false
  /**
   * Riadok „Web je online · posledné publikovanie pred 2 h“. Čas = najnovšie uložený
   * **publikovaný** záznam (kolekcie s konceptmi: len `_status: published`, ostatné a globaly:
   * posledné uloženie). Predvolene zdroje z `recent`; `false` = bez riadku.
   */
  status?: { collections?: string[]; globals?: string[] } | false
  /**
   * Karta „Čaká na teba“: riadky s počtom (napr. koncepty). Riadky s nulou sa skryjú,
   * bez riadkov sa karta neukáže.
   */
  todo?: AdminKitTodoItem[]
  widgets?: AdminKitDashboardWidget[]
  /** Adresa webu pre odkaz „Zobraziť web“ v bočnom paneli (predvolené `nav.siteUrl`). */
  siteUrl?: string
  /** Časová zóna dátumov (predvolene časová zóna servera). */
  timeZone?: string
  /** Jazyk dátumov (predvolene `sk`). */
  locale?: string
  labels?: Partial<AdminKitDashboardLabels>
}

/** Props, ktoré prehľad posiela každému widgetu (plus jeho vlastné `serverProps`). */
export type AdminKitWidgetProps = {
  payload: Payload
  req: PayloadRequest
  i18n: ServerProps['i18n']
  user?: TypedUser | null
  /** Čas vykreslenia prehľadu (ISO), rovnaký pre hlavičku aj widgety. */
  now: string
  timeZone?: string
  locale: string
}
