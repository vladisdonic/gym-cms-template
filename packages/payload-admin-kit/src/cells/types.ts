/** Typy Cell komponentov zoznamu (A2, R4 —, 10.7). */

/**
 * Farby štítkov (tokeny `--kit-pill-*` v `styles/list.css`, mapované na `--ok-*`, `--info-*`,
 * `--warn-*`, `--del-*` z tokens.css).
 */
export const PILL_COLORS = ['green', 'blue', 'amber', 'pink', 'purple', 'gray'] as const
export type PillColor = (typeof PILL_COLORS)[number]

/** Tón štítku stavu: ok = publikované, warn = koncept, info = zmeny v koncepte / naplánované. */
export type StatusTone = 'ok' | 'warn' | 'info'

/** Stav dokumentu s draftmi; `changed` = koncept dokumentu, ktorý už mal publikovanú verziu (Payload). */
export type DocStatus = 'published' | 'draft' | 'changed'

export type PillCellProps = {
  /** Hodnota selectu → farba. Hodnota bez farby je sivá. */
  colors?: Record<string, PillColor>
  /**
   * Hodnota z prepojeného dokumentu namiesto vlastného poľa, napr. `training.category`
   * (UI pole v zozname termínov ukáže kategóriu tréningu). Popisky idú z options poľa
   * v prepojenej kolekcii.
   */
  from?: string
  /**
   * Úprava priamo v zozname: klik zmení hodnotu bez otvorenia dokumentu. Len s
   * oprávnením na pole, nie v drawri výberu ani v koši.
   */
  editable?: boolean
}

export type PersonCellProps = {
  /** Pole s menom v prepojenom dokumente. Predvolene `admin.useAsTitle` kolekcie. */
  titleField?: string
  /** Cesta k obrázku (upload), napr. `photo.image`. Bez nej len iniciály. */
  imagePath?: string
  /**
   * Úprava priamo v zozname: klik zmení hodnotu bez otvorenia dokumentu. Len s
   * oprávnením na pole, nie v drawri výberu ani v koši.
   */
  editable?: boolean
}

export type TimeCellProps = {
  /** Časové pásmo pre dátum/čas (ISO). Text „17:00“ sa ukáže bez zmeny. */
  timeZone?: string
}

export type ToggleCellLabels = {
  on: string
  off: string
}

export type ToggleCellProps = {
  /** Text pre čítačky obrazovky. Slovenské defaulty v `cells/labels.ts`. */
  labels?: Partial<ToggleCellLabels>
  /**
   * Úprava priamo v zozname: klik zmení hodnotu bez otvorenia dokumentu. Len s
   * oprávnením na pole, nie v drawri výberu ani v koši.
   */
  editable?: boolean
}

export type DateCellProps = {
  /** Časové pásmo dňa (napr. `Europe/Bratislava`); bez neho pásmo prehliadača. */
  timeZone?: string
  /**
   * Úprava priamo v zozname: klik zmení hodnotu bez otvorenia dokumentu. Len s
   * oprávnením na pole, nie v drawri výberu ani v koši.
   */
  editable?: boolean
}

export type StatusLabels = Record<DocStatus, string>

export type StatusCellProps = {
  /** Popisky stavov. Slovenské defaulty v `cells/labels.ts`. */
  labels?: Partial<StatusLabels>
}

export type TitleCellProps = {
  /** Cesta k obrázku (upload) v riadku, napr. `cover.image`. Bez obrázka šrafovaná plocha. */
  imagePath: string
}
