import type { AdminKitLabels } from './types'

/** Slovenské defaulty textov UI kitu. */
export const defaultLabels: AdminKitLabels = {
  loginTitle: 'Prihlásenie do administrácie',
  loginSubtitle: 'Spravuj obsah webu {domain}',
  loginNote: 'Nemáš prístup? Požiadaj administrátora webu o pozvánku.',
  loginError: 'Chyba prihlásenia',
  loginLockHint: 'Po {attempts} pokusoch sa účet na {minutes} zamkne.',
  loginMinuteOne: 'minútu',
  loginMinuteFew: 'minúty',
  loginMinuteMany: 'minút',
  loginShowPassword: 'Zobraziť heslo',
  loginHidePassword: 'Skryť heslo',
}

export const resolveLabels = (labels?: Partial<AdminKitLabels>): AdminKitLabels => ({
  ...defaultLabels,
  ...labels,
})
