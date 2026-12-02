/** Typy knižnice médií. */

export type MediaKind = 'image' | 'video' | 'document'

/** Filter nad mriežkou: typ súboru alebo súbory bez popisu (alt). */
export type MediaFilter = 'all' | MediaKind | 'noAlt'

export type AdminKitMediaLabels = {
  /** Prepínač zobrazenia (čítačka obrazovky). */
  view: string
  grid: string
  table: string
  /** Skupina filtrov (čítačka obrazovky). */
  filter: string
  all: string
  images: string
  videos: string
  documents: string
  noAlt: string
  /** Počet súborov podľa slovenského plurálu: 1 súbor, 2–4 súbory, 5+ súborov. */
  files: { one: string; few: string; many: string }
  video: string
  detail: string
  openFull: string
  closeDetail: string
  focal: string
  /** Text pod obrázkom detailu. */
  focalHint: string
  /** `{x}` a `{y}` = percentá zľava a zhora (čítačka obrazovky). */
  focalValue: string
  alt: string
  altFilled: string
  altMissing: string
  altPlaceholder: string
  altHelp: string
  dimensions: string
  size: string
  uploaded: string
  versions: string
  download: string
  saving: string
  saved: string
  saveError: string
  /** Tlačidlo v detaile: nahradí súbor záznamu novým (popis a ohnisko ostanú). */
  replace: string
  /** Text tlačidla počas nahrávania (za ním ` 42 %`). */
  replacing: string
  /** Toast po nahradení. */
  replaced: string
  /** Záložná chyba nahrávania. */
  replaceError: string
  /** Súbor presahuje `REPLACE_MAX_BYTES`. */
  replaceTooLarge: string
}

export type AdminKitMediaOptions = {
  /**
   * Upload kolekcie s knižnicou (mriežka, detail s alt textom a bodom záujmu).
   * Predvolene všetky upload kolekcie bez vlastného List view.
   */
  collections?: string[]
  /** Pole s popisom obrázka; predvolene `alt`. */
  altField?: string
  labels?: Partial<AdminKitMediaLabels>
}

/** Súbor v mriežke a v detaile (serializovateľný, ide zo servera do klienta). */
export type MediaItem = {
  id: string
  href: string
  name: string
  kind: MediaKind
  /** Náhľad do mriežky (obrázok) alebo URL videa. */
  thumb?: string
  /** Väčší náhľad do detailu. */
  preview?: string
  /** Originál na stiahnutie. */
  url?: string
  alt: string
  /** „JPG · 4032 × 3024“ */
  meta: string
  /** „4032 × 3024 px“ */
  dimensions?: string
  /** „312 kB“ */
  size?: string
  /** Dátum nahratia v jazyku adminu. */
  uploaded?: string
  /** Šírky vygenerovaných veľkostí (px), vzostupne. */
  widths: number[]
  /** Bod záujmu v percentách; `null` = kolekcia ho nemá alebo nejde o obrázok. */
  focal: { x: number; y: number } | null
}

/** Počty pre filtre; `null` = nepodarilo sa načítať (filtre sa skryjú). */
export type MediaCounts = Record<MediaFilter, number> | null

/** Props, ktoré plugin posiela vlastnému List view cez `serverProps`. */
export type MediaKitProps = {
  altField: string
  labels: AdminKitMediaLabels
}
