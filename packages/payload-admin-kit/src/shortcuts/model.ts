/**
 * Logika klávesových skratiek: mapa skokov `G` + písmeno, rozpoznanie klávesu a sekvencie,
 * stráže (písanie do poľa). Čisté funkcie bez Reactu a Payloadu → unit testy.
 *
 * Predvolene platia len skratky s ⌘/Ctrl (paleta, uloženie…) a `?` (prehľad, nikam nenaviguje).
 * Rýchle skratky jedným písmenom (`G` + písmeno, `N`) si používateľ zapína sám, aby nikto
 * omylom neskočil do inej sekcie.
 */
import type { CommandEntity, HrefFn } from '../command/model'
import type { KeyLike } from '../command/model'

/** Kľúč mapy skokov pre Prehľad (ostatné kľúče sú slugy kolekcií a globalov). */
export const GO_HOME = 'home'

/** Ako dlho po `G` čaká na druhé písmeno (ms). */
export const SEQUENCE_MS = 2000

/** Po koľkých ms váhania po `G` sa ukáže nápoveda s písmenami. */
export const SEQUENCE_HINT_MS = 500

/** Cieľ skoku `G` + písmeno. */
export type GoTarget = {
  /** Malé písmeno (druhý kláves sekvencie). */
  key: string
  /** `home` alebo slug kolekcie / globalu. */
  slug: string
  label: string
  href: string
}

export type ShortcutAction = { type: 'help' } | { type: 'new' } | { type: 'goto'; target: GoTarget }

/** Stav sekvencie: čas stlačenia `G`, `null` = nič nečaká. */
export type ShortcutState = { leader: number | null }

export const IDLE: ShortcutState = { leader: null }

export type KeyEventLike = KeyLike & { repeat?: boolean; isComposing?: boolean }

// ---------------------------------------------------------------------------
// Mapa skokov
// ---------------------------------------------------------------------------

/**
 * Chyby v mape skokov (kontroluje plugin pri štarte): písmeno musí byť jedno `a`–`z`, každé
 * len raz. `g` a `n` sú povolené (ako druhý kláves sekvencie nekolidujú).
 */
export const goToErrors = (map: Record<string, string>): string[] => {
  const errors: string[] = []
  const seen = new Map<string, string>()
  for (const [slug, raw] of Object.entries(map)) {
    const key = raw.toLowerCase()
    if (!/^[a-z]$/.test(key)) {
      errors.push(`shortcuts.goTo.${slug}: „${raw}“ nie je jedno písmeno a–z`)
      continue
    }
    const other = seen.get(key)
    if (other) errors.push(`shortcuts.goTo: písmeno „${key}“ majú ${other} aj ${slug}`)
    else seen.set(key, slug)
  }
  return errors
}

/**
 * Ciele skokov v poradí mapy (písmená už malé, `shortcutsProps`). Kolekcie a globaly, ktoré používateľ nevidí (nie sú v `entities`),
 * vynechá; kolekcia vedie na zoznam, global na jeho stránku.
 */
export const goTargets = (
  map: Record<string, string>,
  entities: readonly CommandEntity[],
  home: string,
  href: HrefFn,
): GoTarget[] =>
  Object.entries(map).flatMap(([slug, key]): GoTarget[] => {
    if (slug === GO_HOME) return [{ key, slug, label: home, href: href('/') }]
    const entity = entities.find((e) => e.slug === slug)
    if (!entity) return []
    return entity.type === 'collections'
      ? [
          {
            key,
            slug,
            label: entity.plural ?? entity.label,
            href: href(`/collections/${slug}`),
          },
        ]
      : [{ key, slug, label: entity.label, href: href(`/globals/${slug}`) }]
  })

// ---------------------------------------------------------------------------
// Kontext
// ---------------------------------------------------------------------------

/**
 * Slug kolekcie z adresy adminu (`/admin/collections/trainers/12` → `trainers`). Mimo
 * kolekcie (Prehľad, global, účet) `null`.
 */
export const collectionFromPath = (pathname: string, adminRoute: string): string | null => {
  const base = adminRoute === '/' ? '' : adminRoute.replace(/\/$/, '')
  if (base && !pathname.startsWith(`${base}/`)) return null
  const rest = pathname.slice(base.length)
  const match = /^\/collections\/([^/?#]+)/.exec(rest)
  return match ? decodeURIComponent(match[1]) : null
}

type ElementLike = { tagName?: string; isContentEditable?: boolean; type?: string } | null

const NON_TEXT_INPUTS = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
])

/** Fokus je v poli, kam sa píše (input, textarea, select, Lexical) → písmená patria poľu. */
export const isEditable = (el: ElementLike): boolean => {
  if (!el) return false
  if (el.isContentEditable) return true
  const tag = el.tagName?.toUpperCase()
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (tag === 'INPUT') return !NON_TEXT_INPUTS.has((el.type ?? 'text').toLowerCase())
  return false
}

// ---------------------------------------------------------------------------
// Rozpoznanie klávesu
// ---------------------------------------------------------------------------

/**
 * Kláves → akcia a nový stav sekvencie. `handled` = kláves patrí skratke (volajúci zavolá
 * `preventDefault`). Stráže pre fokus v poli a otvorené dialógy rieši volajúci pred týmto
 * volaním.
 *
 * - Písmená sa porovnávajú cez `e.key` (znak na klávese), nie `code`: na QWERTZ sú Y a Z
 *   prehodené a `G Z` musí sedieť na klávese so Z.
 * - Druhý kláves po `G` sa vždy „zje“ (`G N` nespustí „nový“), aj keď skok neexistuje.
 * - `?` potrebuje Shift, preto Shift sám skratku neruší.
 */
export const resolveKey = (
  e: KeyEventLike,
  {
    state,
    now,
    quick,
    targets,
  }: { state: ShortcutState; now: number; quick: boolean; targets: readonly GoTarget[] },
): { state: ShortcutState; action: ShortcutAction | null; handled: boolean } => {
  const none = { state: IDLE, action: null, handled: false }
  if (e.metaKey || e.ctrlKey || e.altKey) return none
  if (e.isComposing) return { ...none, state }
  // Modifikátor sám (Shift pred `?`) sekvenciu neruší.
  if (e.key === 'Shift') return { ...none, state }

  const waiting = quick && state.leader !== null && now - state.leader <= SEQUENCE_MS
  if (waiting) {
    if (e.repeat) return { ...none, state, handled: true }
    const letter = e.key.toLowerCase()
    const target = e.shiftKey ? undefined : targets.find((t) => t.key === letter)
    return {
      state: IDLE,
      action: target ? { type: 'goto', target } : null,
      handled: true,
    }
  }

  if (e.repeat) return none
  if (e.key === '?') return { state: IDLE, action: { type: 'help' }, handled: true }
  if (!quick || e.shiftKey) return none

  const key = e.key.toLowerCase()
  if (key === 'g' && targets.length > 0)
    return { state: { leader: now }, action: null, handled: true }
  if (key === 'n') return { state: IDLE, action: { type: 'new' }, handled: true }
  return none
}
