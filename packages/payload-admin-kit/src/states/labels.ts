import type { AdminKitErrorLabels, AdminKitStatesLabels } from './types'

/** Slovenské defaulty textov stavov. */
export const defaultStatesLabels: AdminKitStatesLabels = {
  locked: '{user} práve upravuje tento dokument. Môžeš si ho zatiaľ len prezerať.',
  anotherUser: 'Iný používateľ',
  takeOver: 'Prevziať úpravy',
  offline: 'Offline · zmeny sa uložia po pripojení',
  unpublished: 'Publikovanie zrušené. Dokument je znova koncept.',
  undo: 'Späť',
  uploading: 'Nahrávam súbor…',
}

/** Slovenské defaulty chyby načítania. */
export const defaultErrorLabels: AdminKitErrorLabels = {
  title: 'Stránku sa nepodarilo načítať',
  text: 'Server neodpovedá alebo nastala chyba. Uložené zmeny sú v bezpečí.',
  retry: 'Skúsiť znova',
  code: 'Kód chyby {code} · {time}',
}
