/** Dialóg publikovania: options pluginu `publish` a texty. */

/** Kontrola pred publikovaním: polia musia byť vyplnené, inak upozornenie (neblokuje). */
export type AdminKitPublishCheck = {
  /** Text splnenej kontroly („SEO titulok a popis sú vyplnené“). */
  label: string
  /** Text upozornenia, keď kontrola neprejde („Chýba SEO titulok alebo popis“); predvolene `label`. */
  missing?: string
  /** Cesty polí (`seo.title`); „Doplniť“ otvorí prvé prázdne. */
  fields: readonly string[]
}

/** Adresa pod nadpisom dialógu (`{{domain}}/{prefix}{slug}`). */
export type AdminKitPublishUrl = {
  /** Pole so slugom (predvolene `slug`). */
  slug?: string
  /** Časť cesty pred slugom, napr. `blog/`. */
  prefix?: string
}

export type AdminKitPublishCollection = {
  /** Nadpis dialógu („Publikovať článok“); predvolene `labels.title`. */
  title?: string
  checks?: readonly AdminKitPublishCheck[]
  /** Predvolene pole `slug` bez prefixu, ak ho kolekcia má; `false` = bez adresy. */
  url?: AdminKitPublishUrl | false
}

export type AdminKitPublishOptions = {
  /** Kolekcie s draftmi, ktorým tlačidlo „Publikovať“ otvorí dialóg (kľúč = slug). */
  collections: Record<string, AdminKitPublishCollection | true>
  labels?: Partial<AdminKitPublishLabels>
}

export type AdminKitPublishLabels = {
  /** Nadpis dialógu, ak ho kolekcia nemá vlastný. */
  title: string
  close: string
  checks: string
  /** Poznámka pod kontrolami. */
  checksNote: string
  /** Odkaz pri nesplnenej kontrole (otvorí pole). */
  fix: string
  /** „Oproti verzii na webe:“ */
  compared: string
  /** Text, keď sa koncept od webu nelíši. */
  noChanges: string
  /** Dokument ešte nebol publikovaný. */
  firstPublish: string
  /** 1 / 2–4 / 5+ zmenených polí. */
  changedOne: string
  changedFew: string
  changedMany: string
  /** Kým sa načíta verzia z webu. */
  loading: string
  compare: string
  cancel: string
  confirm: string
}

/** Props klientskeho tlačidla (`admin.components.edit.PublishButton` → `clientProps.kit`). */
export type PublishKitProps = {
  title: string
  checks: readonly AdminKitPublishCheck[]
  domain?: string
  url?: Required<AdminKitPublishUrl>
  labels: AdminKitPublishLabels
}
