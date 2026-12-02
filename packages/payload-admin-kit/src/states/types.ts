/** Texty stavov. Slovenské defaulty sú v `states/labels.ts`. */
export type AdminKitStatesLabels = {
  /** Pruh nad zamknutým dokumentom; `{user}` = meno alebo e-mail toho, kto ho upravuje. */
  locked: string
  /** Záložné meno, keď Payload nepošle používateľa (len jeho ID). */
  anotherUser: string
  /** Tlačidlo v pruhu zamknutého dokumentu (spustí „Prevziať“ Payloadu). */
  takeOver: string
  /** Štítok v lište dokumentu bez pripojenia. */
  offline: string
  /** Toast po zrušení publikovania. */
  unpublished: string
  /** Akcia v toastoch („Späť“). */
  undo: string
  /** Názov neurčitého pásu pri nahrávaní súboru (čítačky). */
  uploading: string
}

/** Texty chyby načítania. */
export type AdminKitErrorLabels = {
  title: string
  text: string
  retry: string
  /** `{code}` = digest chyby z Next.js, `{time}` = čas chyby. */
  code: string
}

export type AdminKitStatesOptions = {
  labels?: Partial<AdminKitStatesLabels>
}

/** Props `DocState` z pluginu (`clientProps.kit`). */
export type DocStateKitProps = {
  labels: AdminKitStatesLabels
}
