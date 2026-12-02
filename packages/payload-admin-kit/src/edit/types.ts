/** Texty úpravy záznamu. Slovenské defaulty sú v `edit/labels.ts`. */
export type AdminKitEditLabels = {
  /** Tlačidlo v režime písania, keď má kolekcia živý náhľad. */
  showPreview: string
  hidePreview: string
  /** Prepínač pri otvorenom náhľade: popis skupiny a tri režimy. */
  modes: string
  modeWrite: string
  modeSplit: string
  modeOnly: string
  /** Prepínač režimu písania pri kolekcii bez živého náhľadu. */
  writing: string
  /** Bočný panel: stav a dátumy dokumentu. */
  status: string
  created: string
  updated: string
  /** Autor poslednej úpravy (pole `kitEdit.updatedByField`). */
  updatedBy: string
  draft: string
  published: string
  /** Publikovaný dokument s novším konceptom. */
  changed: string
  /** Riadok pod titulkom dokumentu: „Upravené 16. 11. 2026 14:32“. */
  edited: string
  /** Prázdny titulok dokumentu (placeholder). */
  untitled: string
  /** Titulná fotka nad titulkom: prázdna plocha, tlačidlá. */
  coverEmpty: string
  coverPick: string
  coverChange: string
  coverCrop: string
  coverCropDone: string
  /** Ikona v lište dokumentu (nahrádza záložky Payloadu). */
  versions: string
  /** Náhľad bloku bez obsahu. */
  emptyBlock: string
}

/** Adresa dokumentu pod titulkom (`{{domain}}/{prefix}{slug}`). */
export type AdminKitWritingUrl = {
  /** Pole so slugom (predvolene `slug`). */
  slug?: string
  /** Časť cesty pred slugom, napr. `blog/`. */
  prefix?: string
}

/** Režim písania jednej kolekcie: titulok, perex a richText v čitateľnom stĺpci. */
export type AdminKitWritingOptions = {
  /** Pole s titulkom (predvolene `admin.useAsTitle`). */
  title?: string
  /** Textarea s perexom pod titulkom. */
  lead?: string
  /** richText pole (predvolene prvé richText pole na najvyššej úrovni). */
  content?: string
  /**
   * Skupina titulnej fotky (`imageRef`: `image`, `position`) — nad titulkom sa ukáže fotka
   * s výrezom a tlačidlami Zmeniť / Upraviť výrez; pole samo ostáva tam, kde je (panel).
   */
  cover?: string
  /** Adresa pod titulkom; `false` = bez nej. Predvolene pole `slug` bez prefixu, ak existuje. */
  url?: AdminKitWritingUrl | false
}

export type AdminKitEditOptions = {
  /**
   * Kolekcie s režimom písania (kľúč = slug). Polia mimo stĺpca daj do bočného panela
   * cez `admin.position: 'sidebar'`; ⌘\ prepína náhľad.
   */
  writing?: Record<string, AdminKitWritingOptions | true>
  /**
   * Stav a dátumy dokumentu na začiatku bočného panela (pole `type: 'ui'`, v DB nie je).
   * `true` = všetky kolekcie, zoznam slugov = len tieto; predvolene vypnuté.
   */
  panel?: boolean | string[]
  labels?: Partial<AdminKitEditLabels>
}

/**
 * Náhľad bloku v poli `blocks`: cesty k poliam riadku bloku, z ktorých
 * sa poskladá náhľad. Všetko je voliteľné; chýbajúce časti sa nevykreslia.
 */
export type BlockPreviewFields = {
  /** Malý text nad nadpisom (eyebrow, drobčeky). */
  kicker?: string
  /** Nadpis bloku (text alebo textarea, nové riadky sa zachovajú). */
  title?: string
  /** Text: textarea alebo richText (Lexical JSON → prvé vety). */
  text?: string
  /** Upload (ID alebo dokument z Médií) — náhľad obrázka vpravo. */
  image?: string
  /** Pole array s tlačidlami; `label` = cesta k textu tlačidla v riadku. */
  buttons?: { path: string; label: string }
}

/** `clientProps` komponentu `BlockPreview` (z `documentBlock`). */
export type BlockPreviewProps = BlockPreviewFields & {
  /** Jednotné číslo bloku („Hlavička stránky“). */
  label: string
  /** Kolekcia uploadu `image` (doplní `documentBlock` z configu bloku). */
  imageCollection?: string
  labels: Pick<AdminKitEditLabels, 'emptyBlock'>
}
