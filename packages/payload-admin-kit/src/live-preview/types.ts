/** Živý náhľad (A4): options pluginu `livePreview` a texty rámu náhľadu. */

/** Šírka a výška zariadenia v náhľade (Payload `admin.livePreview.breakpoints`). */
export type AdminKitBreakpoint = {
  /** `desktop` | `tablet` | `mobile` určuje ikonu; iný názov dostane ikonu podľa šírky. */
  name: string
  label: string
  width: number
  height: number
}

/** Čo sa práve upravuje: slug kolekcie alebo globalu a hodnoty formulára. */
export type AdminKitPreviewTarget = {
  collection?: string
  global?: string
  data: Record<string, unknown>
}

export type AdminKitLivePreviewOptions = {
  /**
   * Adresa náhľadu (absolútna alebo relatívna k adminu). `null` / `undefined` = náhľad sa
   * pre tento dokument neukáže (napr. článok bez slugu).
   */
  url: (target: AdminKitPreviewTarget) => string | null | undefined
  /** Kolekcie so živým náhľadom. */
  collections?: string[]
  /** Globaly so živým náhľadom. */
  globals?: string[]
  /** Predvolene počítač 1440, tablet 768, mobil 390. */
  breakpoints?: AdminKitBreakpoint[]
  labels?: Partial<AdminKitLivePreviewLabels>
}

export type AdminKitLivePreviewLabels = {
  /** Popis oblasti náhľadu pre čítačky. */
  region: string
  desktop: string
  tablet: string
  mobile: string
  /** Popis skupiny tlačidiel zariadení. */
  devices: string
  /** Výška zariadenia, ktoré vyplní plochu („1440 × auto“). */
  auto: string
  /** Stav po pripojení náhľadu (web poslal `ready`). */
  live: string
  /** Stav, kým sa náhľad načítava. */
  connecting: string
  /** Popis lišty s adresou. */
  address: string
  /** Tlačidlo, ktoré náhľad znova načíta. */
  refresh: string
  /** Odkaz, ktorý otvorí náhľad v novej karte. */
  openInNewTab: string
}

/** Props klientskeho rámu náhľadu (`clientProps` v `views.edit.livePreview`). */
export type LivePreviewFrameProps = {
  labels: AdminKitLivePreviewLabels
}
