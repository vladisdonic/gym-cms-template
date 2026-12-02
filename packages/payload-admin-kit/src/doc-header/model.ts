import { isInternalSlug } from '../shared/slots'
import { type KitI18n, translate } from '../shared/text'

/**
 * Drobčeky jednoriadkovej hlavičky dokumentu.
 * Položky preberá z drobčekov Payloadu (`useStepNav`, nastavuje ich `SetDocumentStepNav`),
 * takže nový záznam, kôš, titulok podľa `useAsTitle` aj skryté kolekcie ostávajú podľa Payloadu.
 */
export type CrumbSource<L> = { label: L; url?: string }

export type Crumb<L> = {
  label: L
  /** Odkaz; posledná položka (aktuálna stránka) ho nemá. */
  href?: string
  current: boolean
}

const isEmpty = (label: unknown) =>
  label === undefined || label === null || (typeof label === 'string' && label.trim() === '')

/** Položky bez textu vypustí; posledná je aktuálna stránka bez odkazu. */
export const buildCrumbs = <L>(items: readonly CrumbSource<L>[]): Crumb<L>[] => {
  const visible = items.filter((item) => !isEmpty(item.label))
  return visible.map((item, i) => {
    const current = i === visible.length - 1
    return { label: item.label, href: current ? undefined : item.url || undefined, current }
  })
}

/** Kolekcie, ktoré hlavičku nedostanú: interné kolekcie Payloadu a výnimky projektu. */
export const hasDocHeader = (slug: string, exclude: readonly string[] = []) =>
  !isInternalSlug(slug) && !exclude.includes(slug)

/** Popis kolekcie/globalu (`admin.description`) v jazyku adminu; funkciu klient nedostane. */
export const descriptionText = (description: unknown, i18n: KitI18n): string | undefined =>
  translate(typeof description === 'function' ? undefined : description, i18n).trim() || undefined

/** Názov ui poľa s nadpisom záznamu (`DocHeading`). */
export const HEADING_FIELD = 'kitDocHeading'
