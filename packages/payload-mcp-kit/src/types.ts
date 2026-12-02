import type { CollectionSlug, GlobalSlug } from 'payload'

/** Texty, ktoré balík ukazuje v admine a posiela AI klientom. Prepísateľné cez `labels`. */
export type McpKitLabels = {
  /** Kolekcia API kľúčov v admine, jednotné číslo. */
  keysSingular: string
  /** Kolekcia API kľúčov v admine, množné číslo. */
  keysPlural: string
  /** Popis kolekcie kľúčov v admine. */
  keysDescription: string
  /** Pole `source`. */
  keySource: string
  keySourceManual: string
  keySourceOauth: string
  /** Polia pluginu (`user`, `label`, `description`). */
  keyUser: string
  keyUserDescription: string
  keyLabel: string
  keyLabelDescription: string
  keyDescription: string
  /** Checkboxy oprávnení v skupine kolekcie/globalu. */
  operations: { find: string; create: string; update: string; delete: string }
  /** Skupina vlastných nástrojov a ich checkboxy (podľa `toCamelCase(name)`). */
  toolsGroup: string
  tools: Record<string, string>
  /** Obrazovka schválenia OAuth. Zástupné: {client}, {domain}, {email}. */
  authorizeTitle: string
  authorizeText: string
  authorizeAccount: string
  authorizeAllow: string
  authorizeDeny: string
  authorizeInvalidTitle: string
  authorizeInvalidText: string
  /** Názov kľúča vydaného cez OAuth. Zástupné: {client}, {date}. */
  oauthKeyLabel: string
}

export type McpKitOptions = {
  /** Názov servera pre MCP klientov, napr. „Gym Starter web“. */
  name: string
  /** Popis webu pre AI (jazyk textov, čo je kde). Balík k nemu pridá pevné pravidlá práce. */
  instructions: string
  /** Kolekcie a globaly, ktoré sa cez MCP nesprístupnia. Auth kolekcie a `payload-*` sú vylúčené vždy. */
  exclude?: Array<CollectionSlug | GlobalSlug>
  /** Vlastný popis nástroja pre AI (inak z `labels` a `admin.description`). */
  descriptions?: Partial<Record<CollectionSlug | GlobalSlug, string>>
  /** Skupina kolekcie API kľúčov v ľavom menu adminu. */
  adminGroup?: string
  /** Rola, ktorá vidí a spravuje kľúče všetkých používateľov. Ostatní len svoje. */
  isAdmin?: (user: unknown) => boolean
  /**
   * Hostitelia, z ktorých smie `upload_media_from_url` sťahovať aj mimo verejného internetu
   * (napr. `localhost` v e2e testoch). Mimo `NODE_ENV=production` sa ignoruje len prázdny zoznam;
   * v produkcii sa ignoruje vždy.
   */
  allowHosts?: string[]
  /**
   * Adresy webu pre `locate` (cesta → dokument). Kolekcie vzorom s parametrom poľa
   * (`posts: '/blog/:slug'`), globaly cestou stránky, na ktorej sa zobrazujú (`pricing: '/treningy'`).
   * Viac globalov môže mať rovnakú cestu.
   */
  routes?: {
    collections?: Partial<Record<CollectionSlug, string>>
    globals?: Partial<Record<GlobalSlug, string>>
  }
  /** OAuth pre claude.ai a ChatGPT (spec 5). */
  oauth?: {
    /** Ďalšie presné `redirect_uri` okrem claude.ai, chatgpt.com a loopback adries. */
    redirectUris?: string[]
  }
  labels?: Partial<McpKitLabels>
}
