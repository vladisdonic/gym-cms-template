/**
 * Verejné typy admin kitu. Každá fáza (A1 nav, A2 list …) pridáva do `AdminKitOptions`
 * vlastný kľúč, nie polia v koreni.
 */
import type { AdminKitCommandOptions } from './command/types'
import type { AdminKitDashboardOptions } from './dashboard/types'
import type { AdminKitDocHeaderOptions } from './doc-header/types'
import type { AdminKitEditOptions } from './edit/types'
import type { AdminKitEmptyOptions } from './empty/types'
import type { AdminKitFieldFocusOptions } from './field-focus/types'
import type { AdminKitFieldsOptions } from './fields/types'
import type { AdminKitListOptions } from './list/types'
import type { AdminKitLivePreviewOptions } from './live-preview/types'
import type { AdminKitMediaOptions } from './media/types'
import type { AdminKitNavOptions } from './nav/types'
import type { AdminKitPanelOptions } from './panel/types'
import type { AdminKitUsageOptions } from './usage/types'
import type { AdminKitPublishOptions } from './publish/types'
import type { AdminKitShortcutsOptions } from './shortcuts/types'
import type { AdminKitStatesOptions } from './states/types'
import type { AdminKitUnsavedOptions } from './unsaved/types'
import type { AdminKitVersionsOptions } from './versions/types'
import type { AdminKitWarmupOptions } from './warmup/types'

export type * from './command/types'
export type * from './dashboard/types'
export type * from './doc-header/types'
export type * from './edit/types'
export type * from './empty/types'
export type * from './field-focus/types'
export type * from './fields/types'
export type * from './list/types'
export type * from './live-preview/types'
export type * from './media/types'
export type * from './nav/types'
export type * from './panel/types'
export type * from './usage/types'
export type * from './relation/types'
export type * from './position/types'
export type * from './publish/types'
export type * from './shortcuts/types'
export type * from './states/types'
export type * from './unsaved/types'
export type * from './versions/types'
export type * from './warmup/types'

/**
 * Ikona v navigácii, v drobčekovej navigácii a značka na prihlásení (Payload
 * `admin.components.graphics.Icon` a `Logo`, R7a: štvorec 36 px + názov). Bez nej iniciály.
 */
export type AdminKitIcon = {
  src: string
  /** Predvolene `brand.name`. */
  alt?: string
}

export type AdminKitBrand = {
  /** Názov webu, záložný text pre alt a pre logo bez obrázka. */
  name: string
  /**
   * Doména webu (`{{domain}}` v návrhu), napr. `example.com` — prefix URL v poliach.
   * Protokol a koncové lomítko kit odstráni.
   */
  domain?: string
  icon?: AdminKitIcon
}

/** Písmo nadpisov dokumentu (`{{titleFamily}}`); UI je vždy Inter. */
export type AdminKitTitleFont = 'inter' | 'newsreader' | 'space-grotesk'

/** Texty UI kitu. Slovenské defaulty sú v `labels.ts`, projekt prepíše len to, čo potrebuje. */
export type AdminKitLabels = {
  /** Nadpis prihlásenia. */
  loginTitle: string
  /** Podnadpis prihlásenia; `{domain}` = `brand.domain`, bez domény `brand.name`. */
  loginSubtitle: string
  /** Poznámka pod formulárom prihlásenia. */
  loginNote: string
  /** Začiatok pruhu chyby prihlásenia, za ním hláška Payloadu. */
  loginError: string
  /**
   * Veta o zamknutí účtu za hláškou; `{attempts}` = `maxLoginAttempts`, `{minutes}` =
   * `lockTime` kolekcie používateľov („10 minút“).
   */
  loginLockHint: string
  /** Tvary minút pre `{minutes}`: 1 / 2–4 / ostatné. */
  loginMinuteOne: string
  loginMinuteFew: string
  loginMinuteMany: string
  /** Tlačidlo oka v poli hesla. */
  loginShowPassword: string
  loginHidePassword: string
}

export type AdminKitOptions = {
  brand: AdminKitBrand
  /** Akcent (`--accent`) ako hex `#RRGGBB`; predvolene `#2F5BEA`. */
  accent?: string
  /**
   * Písmo nadpisov dokumentu (`--font-title`); predvolene `inter`. Iné písmo musí projekt
   * načítať cez next/font v `(payload)/layout.tsx` s premennou `--font-newsreader`
   * alebo `--font-space-grotesk`.
   */
  titleFont?: AdminKitTitleFont
  labels?: Partial<AdminKitLabels>
  /** Bočný panel (A1): skupiny, ikony, počty, pätička. */
  nav?: AdminKitNavOptions
  /** Prehľad (A1): rýchle akcie, naposledy upravené, widgety. */
  dashboard?: AdminKitDashboardOptions
  /** Úprava záznamu (A3): režim písania a jeho texty. */
  edit?: AdminKitEditOptions
  /** Jednoriadková hlavička dokumentu s drobčekmi; `false` = hlavička Payloadu. */
  docHeader?: AdminKitDocHeaderOptions | false
  /** Panel dokumentu so záložkami Stránka / SEO / Verzie (balík 4); zapína ho `edit.panel`. */
  panel?: AdminKitPanelOptions
  /** „Použité na webe“ v paneli dokumentu: kolekcie, zlúčené riadky, bloky v richTexte. */
  usage?: AdminKitUsageOptions
  /** Paleta príkazov ⌘K (A3); `false` = bez palety. */
  command?: AdminKitCommandOptions | false
  /**
   * Klávesové skratky (10.10): prehľad `?`, rýchle skratky `G` + písmeno a `N` (používateľ
   * si ich zapína sám); `false` = bez skratiek.
   */
  shortcuts?: AdminKitShortcutsOptions | false
  /** Živý náhľad (A4): kolekcie a globaly, URL, breakpointy. */
  livePreview?: AdminKitLivePreviewOptions
  /** Klik v náhľade otvorí pole (A5): texty; `false` = vypnuté. */
  fieldFocus?: AdminKitFieldFocusOptions | false
  /** Sada polí: číslované riadky array a texty počítadla/steppera. */
  fields?: AdminKitFieldsOptions
  /** Zoznamy: štítok stavu v stĺpci Stav, galéria s rýchlym náhľadom. */
  list?: AdminKitListOptions
  /** Prihlásenie: nadpis a poznámka cez `beforeLogin`/`afterLogin`; `false` = bez nich. */
  login?: false
  /** Knižnica médií: mriežka, filtre typu, detail s alt textom a bodom záujmu; `false` = vypnutá. */
  media?: AdminKitMediaOptions | false
  /** Dialóg publikovania: kontrola pred publikovaním a zmeny oproti webu. */
  publish?: AdminKitPublishOptions
  /** Zoznam verzií a porovnanie pre kolekcie s verziami; `false` = vzhľad Payloadu. */
  versions?: AdminKitVersionsOptions | false
  /** Stavy: pruh zamknutého dokumentu, štítok Offline, počet notifikácií; `false` = bez nich. */
  states?: AdminKitStatesOptions | false
  /**
   * Zahriatie databázy pri návrate editora po nečinnosti (DB s uspávaním compute, napr. Neon
   * Free); predvolene vypnuté.
   */
  warmup?: AdminKitWarmupOptions | boolean
  /** Lišta neuložených zmien a stav uloženia v hlavičke; `false` = bez nich. */
  unsaved?: AdminKitUnsavedOptions | false
  /** Prázdne stavy zoznamov s akciou a nápovedou skratky; `false` = Payload. */
  empty?: AdminKitEmptyOptions | false
}

/** Props, ktoré plugin posiela grafike cez `serverProps`. */
export type AdminKitGraphicsProps = {
  brand: AdminKitBrand
  labels: AdminKitLabels
}
