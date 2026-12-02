/** Zahriatie databázy pri návrate editora (option `warmup`). */
export type AdminKitWarmupOptions = {
  /**
   * Po koľkých minútach bez požiadavky na server sa pri návrate editora pošle zahrievací dotaz.
   * Predvolene 4 (Neon Free uspí compute po 5 minútach bez dotazu).
   */
  idleMinutes?: number
}

/** Props providera (`admin.components.providers` → `clientProps.kit`). */
export type DbWarmupKitProps = {
  idleMs: number
}
