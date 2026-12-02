/** Pravý panel dokumentu so záložkami. Texty a options. */
import type { AdminKitEditLabels } from '../edit/types'
import type { AdminKitVersionsLabels } from '../versions/types'
import type { UsageListKitProps } from '../usage/types'

/** Záložky panela v poradí tablistu. */
export const PANEL_TABS = ['page', 'seo', 'versions'] as const
export type PanelTab = (typeof PANEL_TABS)[number]

export type AdminKitPanelLabels = {
  /** Popis tablistu pre čítačky. */
  tabs: string
  page: string
  seo: string
  versions: string
  /** Záložka obsahuje pole s chybou. */
  tabError: string
  /** Odkaz pod poslednými verziami na celý zoznam. */
  allVersions: string
  /** Chyba pri načítaní verzií. */
  versionsError: string
  /** Nadpis náhľadu výsledku v Googli. */
  serp: string
  /**
   * Verdikt dĺžky vykreslených textov napravo od nadpisu; `{count}` = počet znakov titulku
   * alebo popisu tak, ako ich ukáže Google (titulok so šablónou webu).
   */
  serpOk: string
  serpTitleLong: string
  serpTitleShort: string
  serpDescriptionLong: string
  serpDescriptionShort: string
}

/** Zdroj textu náhľadu: cesta poľa, alebo cesta s podmienkou (napr. len ak je blok hlavička). */
export type SerpSource = string | { path: string; when?: { path: string; equals: string } }

/** Náhľad v Googli — rovnaký reťazec záloh, aký používa web pri metadátach. */
export type AdminKitPanelSeoOptions = {
  /** Polia bočného panela na záložke SEO (mená na najvyššej úrovni, napr. `['seo']`). */
  fields: string[]
  /** Vlastný titulok a popis (predvolene `seo.title`, `seo.description`). */
  title?: string
  description?: string
  /** Zálohy podľa kolekcie: názov do šablóny a popis, ak vlastný chýba. */
  collections?: Record<string, { name?: SerpSource[]; description?: SerpSource[] }>
  /** Globál s predvolenými hodnotami (cesty v jeho dátach). */
  site?: { global: string; defaultTitle?: string; titleTemplate?: string; description?: string }
  /** Zástupné miesta zo seedu, ktoré web do popisu nedá (RegExp ako `source` a `flags`). */
  placeholder?: { source: string; flags?: string }
}

/** `clientProps.kit` poľa `SerpPreview` (plugin ho vloží za polia SEO). */
export type SerpKitProps = {
  /** Trieda záložky (ui pole Payload nebalí do wrappera s `admin.className`). */
  className?: string
  title: string
  description: string
  name: SerpSource[]
  fallbacks: SerpSource[]
  site?: AdminKitPanelSeoOptions['site']
  placeholder?: AdminKitPanelSeoOptions['placeholder']
  domain?: string
  /** Časť cesty pred slugom (`blog/`) a pole so slugom; bez slugu len doména. */
  prefix?: string
  slug?: string
  labels: Pick<
    AdminKitPanelLabels,
    | 'serp'
    | 'serpOk'
    | 'serpTitleLong'
    | 'serpTitleShort'
    | 'serpDescriptionLong'
    | 'serpDescriptionShort'
  >
}

export type AdminKitPanelOptions = {
  /**
   * Záložka SEO: jej polia a náhľad v Googli. Ostatné polia bočného panela sú na záložke
   * Stránka. Panel zapína `edit.panel`.
   */
  seo?: AdminKitPanelSeoOptions
  /** Záložka Verzie s poslednými verziami (pri kolekciách s verziami); predvolene zapnutá. */
  versions?: boolean
  labels?: Partial<AdminKitPanelLabels>
}

/** `clientProps.kit` komponentu `DocPanel` (plugin ich poskladá pre každú kolekciu). */
export type DocPanelKitProps = {
  /** Záložky, ktoré má kolekcia (bez polí na SEO záložke SEO nie je). */
  tabs: PanelTab[]
  /** Cesta poľa bočného panela → záložka (`slug`, `seo`, `cover`). */
  paths: Record<string, Exclude<PanelTab, 'versions'>>
  /** Časové pásmo časov verzií (rovnaké ako zoznam verzií). */
  timeZone?: string
  labels: AdminKitPanelLabels
  /** Texty hlavičky panela (stav, dátumy) z `edit`. */
  edit: AdminKitEditLabels
  /** Druhy verzií a dni z modulu `versions`. */
  versionLabels: AdminKitVersionsLabels
  /** „Použité na webe“ na záložke Stránka (kolekcie z `usage.collections`). */
  usage?: UsageListKitProps
  /** Kolekcia má pole autora (`kitEdit.updatedByField`) → autor pri verziách. */
  author?: true
}
