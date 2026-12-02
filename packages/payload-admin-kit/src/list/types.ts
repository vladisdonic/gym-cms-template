/** Typy zoznamov: štítok stavu a galéria. */
import type { PayloadRequest } from 'payload'

import type { EditLabels } from '../cells/edit/labels'
import type { DocStatus, StatusLabels } from '../cells/types'
import type { FilterOp } from './filters'
import type { SavedView } from './views'

export type ListView = 'gallery' | 'table'

/** Galéria kolekcie. Cesty sú bodkové, napr. `cover.image`. */
export type AdminKitGalleryOptions = {
  /** Obrázok karty a náhľadu (upload). Bez neho šrafovaná plocha. */
  image?: string
  /** Kategória nad titulkom (select, popisok z options). */
  category?: string
  /** Dátum karty a náhľadu; podľa neho radí tlačidlo „Najnovšie“. */
  date?: string
  /** Text v rýchlom náhľade (perex). */
  excerpt?: string
  /** Autor v rýchlom náhľade (text). */
  author?: string
  /** URL v rýchlom náhľade: pole so slugom a prefix cesty, napr. `{ field: 'slug', prefix: 'blog/' }`. */
  url?: { field: string; prefix?: string }
  /** Časové pásmo dátumu (napr. `Europe/Bratislava`). */
  timeZone?: string
  /** Zobrazenie, kým si ho používateľ neprepne (uloží sa v cookie); predvolene galéria. */
  defaultView?: ListView
}

/**
 * Pracovná plocha zoznamu: akcie riadku, peek, filtre, pohľady. Kolekcia v
 * `list.workspace` dostane List view kitu aj bez galérie.
 */
export type AdminKitWorkspaceOptions = {
  /** Vlastnosti upraviteľné v peeku, cesty polí najvyššej úrovne. */
  peek?: string[]
  /** Číselné pole ručného poradia, napr. `order`. */
  reorder?: string
  /** Hromadné akcie: pole kategórie (select) a duplikovanie. */
  bulk?: { category?: string; duplicate?: boolean }
  /**
   * Predvolené záložky pohľadov pre všetkých; každý si k nim uloží vlastné a predvolené
   * si môže skryť. Filtre sú čipy (`{ field, op, value }`), napr. `{ field: 'publishedAt',
   * op: 'this_month' }`.
   */
  views?: SavedView[]
}

export type AdminKitListLabels = {
  view: string
  gallery: string
  table: string
  /** Skupina filtrov stavu (čítačka obrazovky). */
  statusFilter: string
  all: string
  published: string
  drafts: string
  newest: string
  oldest: string
  peek: string
  openFull: string
  closePeek: string
  status: string
  category: string
  author: string
  date: string
  url: string
  /** Menu „⋯“ záznamu. */
  actions: string
  open: string
  duplicate: string
  copyLink: string
  linkCopied: string
  delete: string
  deleteTitle: string
  /** `{title}` = názov záznamu. */
  deleteText: string
  deleted: string
  cancel: string
  actionError: string
  /** Akcia „Náhľad“ pri riadku tabuľky. */
  peekAction: string
  loading: string
  loadError: string
  /** „+ Filter“ s čipmi. */
  filters: string
  addFilter: string
  customFilter: string
  removeFilter: string
  chooseField: string
  apply: string
  filterOps: Record<FilterOp, string>
  /** Záložky pohľadov. */
  views: string
  saveView: string
  viewName: string
  save: string
  viewActions: string
  renameView: string
  deleteView: string
  hideView: string
  /** `{n}` = počet skrytých. */
  restoreViews: string
  /** Hromadné akcie; `{n}` = počet. Počet vybraných ukazuje lišta výberu Payloadu. */
  bulkActions: string
  bulkChange: string
  bulkDone: string
  bulkFailed: string
  bulkLimit: string
  /** Pri „Vybrať všetko“ naprieč stranami. */
  bulkPageOnly: string
  /** Zaškrtávacie políčko karty galérie: „Vybrať: {title}“. */
  select: string
  /** Ručné poradie. */
  moveUp: string
  moveDown: string
  dragHandle: string
  reorderError: string
}

export type AdminKitListOptions = {
  /**
   * Štítok stavu s bodkou v stĺpci Stav (`_status`) všetkých kolekcií s draftmi;
   * predvolene zapnutý.
   */
  status?: boolean
  /** Galéria s rýchlym náhľadom a prepínačom Galéria / Tabuľka: slug kolekcie → nastavenia. */
  gallery?: Record<string, AdminKitGalleryOptions>
  /** Pracovná plocha (akcie riadku, peek, filtre, pohľady): slug kolekcie → nastavenia. */
  workspace?: Record<string, AdminKitWorkspaceOptions>
  labels?: Partial<AdminKitListLabels>
  /** Popisky stavov (Publikované / Koncept / Zmeny v koncepte). */
  statusLabels?: Partial<StatusLabels>
  /** Texty úprav priamo v bunke (`editable` pri bunkách kitu). */
  editLabels?: Partial<EditLabels>
  /** Časové pásmo klubu pre filtre dátumov („tento mesiac“), napr. `Europe/Bratislava`. */
  timeZone?: string
  /** Ručné poradie ťahaním: zápis beží v jednej transakcii. */
  reorder?: AdminKitReorderOptions
}

export type AdminKitReorderOptions = {
  /**
   * `context` operácií prečíslovania, napr. `{ disableRevalidate: true }`, aby hooky
   * webu nerevalidovali počas transakcie (stránka by sa pregenerovala zo starých dát).
   */
  context?: Record<string, unknown>
  /** Raz po commite celého poradia (napr. revalidácia webu). */
  afterCommit?: (req: PayloadRequest) => Promise<void> | void
}

/** Karta galérie (serializovateľná, ide z server komponentu do klienta). */
export type GalleryItem = {
  id: string
  title: string
  href: string
  status?: DocStatus
  category?: string
  date?: string
  excerpt?: string
  author?: string
  url?: string
  image?: string
}

/** Počty pre filtre stavu; `null` = kolekcia bez draftov. */
export type StatusCounts = { all: number; published: number; draft: number } | null

/** Props, ktoré plugin posiela vlastnému List view cez `serverProps`. */
export type ListKitProps = {
  /** Bez galérie = len tabuľka (kolekcia len v `workspace`). */
  gallery?: AdminKitGalleryOptions
  workspace: AdminKitWorkspaceOptions
  timeZone?: string
  labels: AdminKitListLabels
  statusLabels: StatusLabels
}
