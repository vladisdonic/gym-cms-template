/** Texty UI sady polí. Slovenské defaulty sú v `labels.ts`. */
export type AdminKitFieldsLabels = {
  /** Doplnok počítadla pre čítačky: „42 / 60 znakov“. */
  characters: string
  /** Počet riadkov poľa array s limitom; `{count}` a `{max}` sa nahradia. */
  rowCount: string
  /** Tlačidlá steppera čísla. */
  decrease: string
  increase: string
}

export type AdminKitFieldsOptions = {
  /**
   * Číslované riadky polí `array` (01, 02 …) s titulkom z prvého textového poľa riadku
   * a počet „3 z max. 6“ pri `maxRows`. Pole s vlastným `RowLabel` kit nemení. Predvolene zapnuté.
   */
  arrays?: boolean
  labels?: Partial<AdminKitFieldsLabels>
}

/** `clientProps` počítadla znakov (`kitField.counter`). */
export type CharCounterProps = {
  /** Odporúčané maximum (napr. 60 pre SEO titulok). Nad ním je počet v `--danger`. */
  max: number
  /** Odporúčané minimum; od neho po `max` je počet zelený (`--ok-fg-2`). */
  min?: number
  labels?: Pick<AdminKitFieldsLabels, 'characters'>
}

/** `clientProps` prefixu URL (`kitField.prefix`). */
export type PrefixFieldProps = {
  /** Časť cesty za doménou, napr. `blog/`. */
  prefixPath?: string
  /** Celý text prefixu namiesto `brand.domain` + `prefixPath`. */
  prefixText?: string
}

/** `clientProps` tlačidla steppera (`kitField.stepper`). */
export type StepButtonProps = {
  direction: -1 | 1
  step?: number
  labels?: Pick<AdminKitFieldsLabels, 'decrease' | 'increase'>
}

/** `clientProps` titulku riadku array (pridáva plugin). */
export type ArrayRowLabelProps = {
  /** Cesta poľa v riadku, ktorého hodnota je titulok (napr. `title`). */
  title?: string
  /** Text, keď je titulok prázdny (`labels.singular` poľa). */
  fallback?: string
}

/** `clientProps` počtu riadkov array (pridáva plugin pri `maxRows`). */
export type ArrayRowCountProps = {
  max: number
  label: string
}
