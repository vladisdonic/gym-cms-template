/**
 * Zapamätané otvorenie priečinkov bočného panela. Ukladá sa do Payload
 * preferences (`payload-preferences`, per používateľ, bez zmeny schémy) ako
 * `{ [názov priečinka]: true | false }`; panel ho číta na serveri, takže pri načítaní nebliká.
 */
export const FOLDERS_PREFERENCE = 'kit-nav-folders'

export type FolderPrefs = Record<string, boolean>

/** Hodnota z preferences → len dvojice názov → boolean (staré alebo poškodené dáta vypadnú). */
export const parseFolderPrefs = (value: unknown): FolderPrefs => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).filter(
      (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
    ),
  )
}

/**
 * Otvorený priečinok: klik používateľa od posledného príchodu (`local`); inak otvorený, keď je
 * v ňom aktuálna stránka; inak zapamätaná voľba, inak predvolené z configu. Príchod na stránku
 * v priečinku `local` zruší (NavClient), takže po odchode rozhoduje to, čo je zapamätané.
 */
export const isFolderOpen = ({
  local,
  saved,
  defaultOpen,
  hasActive,
}: {
  local?: boolean
  saved?: boolean
  defaultOpen: boolean
  hasActive: boolean
}) => local ?? (hasActive || (saved ?? defaultOpen))
