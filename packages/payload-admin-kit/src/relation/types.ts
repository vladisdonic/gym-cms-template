/** Hover karta na vzťahu: options poľa a texty. */

export type RelationHoverOptions = {
  /** Cesta k uploadu fotky v prepojenom zázname (`photo.image`); bez nej iniciály. */
  image?: string
  /** Cesta k podnadpisu (`role`, `description`). */
  subtitle?: string
  labels?: Partial<RelationHoverLabels>
}

export type RelationHoverLabels = {
  /** Odkaz na prepojený záznam (len myšou; karta je popis poľa). */
  open: string
  /** Počet použití, ak endpoint „Použité na webe“ kolekciu pozná: „Použité na webe · 3“. */
  used: string
}

/** `clientProps.kit` komponentu `RelationHover`. */
export type RelationHoverKitProps = {
  image?: string
  subtitle?: string
  labels: RelationHoverLabels
}

/** Dáta karty po načítaní. */
export type RelationCard = {
  title: string
  subtitle?: string
  image?: string
  href: string
  /** Riadky počtov („Termíny rozvrhu · 3“); prázdne = bez riadku. */
  counts: string[]
}
