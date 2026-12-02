/** Texty stavu uloženia a lišty neuložených zmien. Slovenské defaulty sú v `unsaved/labels.ts`. */
export type AdminKitUnsavedLabels = {
  /** Lišta aj stav v hlavičke pri zmenenom formulári. */
  unsaved: string
  discard: string
  save: string
  /** Chyba pri zahodení (napr. bez pripojenia). */
  discardError: string
  /** Stav v hlavičke: `{time}` = relatívny čas alebo dátum. */
  saved: string
  saving: string
  /** `{n}` = počet. */
  seconds: string
  minutes: string
  hours: string
}

export type AdminKitUnsavedOptions = {
  labels?: Partial<AdminKitUnsavedLabels>
}

/** Props `UnsavedBar` a `SaveState` z pluginu (`clientProps.kit`). */
export type UnsavedKitProps = {
  labels: AdminKitUnsavedLabels
}
