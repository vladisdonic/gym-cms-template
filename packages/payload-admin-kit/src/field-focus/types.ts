/** Klik v náhľade otvorí pole (A5): options pluginu `fieldFocus` a texty. */

export type AdminKitFieldFocusLabels = {
  /** Nápoveda dole v živom náhľade, kým editor prvýkrát neklikne na text. */
  hint: string
  /** Hlásenie, keď sa pole z náhľadu vo formulári nenašlo (podmienka, oprávnenie). */
  notFound: string
}

export type AdminKitFieldFocusOptions = {
  labels?: Partial<AdminKitFieldFocusLabels>
}

/** Props providera (`admin.components.providers` → `clientProps.kit`). */
export type FieldFocusKitProps = {
  labels: AdminKitFieldFocusLabels
}
