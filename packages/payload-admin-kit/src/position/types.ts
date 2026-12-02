/** Výrez fotky klikom: options a texty. */

export type PositionLabels = {
  /** Popis bodu pre čítačky. */
  label: string
  /** Text pod obrázkom. */
  hint: string
  /** Hodnota pre čítačky: `{x}`, `{y}`. */
  value: string
  /** Tlačidlo, ktoré výrez vymaže (prázdne = stred). */
  reset: string
}

export type PositionPickerOptions = {
  /** Súrodenecké pole uploadu (predvolene `image`). */
  image?: string
  /** Kolekcia uploadu (predvolene `media`). */
  relationTo?: string
  labels?: Partial<PositionLabels>
}

/** `clientProps` komponentu `PositionAfterInput`. */
export type PositionKitProps = { image: string; relationTo: string; labels: PositionLabels }
