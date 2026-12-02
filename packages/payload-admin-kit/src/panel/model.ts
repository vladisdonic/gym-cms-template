/**
 * Čistá logika panela dokumentu: ktoré pole bočného panela patrí na ktorú
 * záložku, záložka cesty poľa a záložky s chybou. Bez Reactu → unit testy.
 */
import type { Field } from 'payload'

import { PANEL_TABS, type PanelTab } from './types'

export type FieldTab = Exclude<PanelTab, 'versions'>

/** Trieda poľa bočného panela podľa záložky (štýly v `styles/panel.css`). */
export const tabClass = (tab: FieldTab) => `kit-panel-tab--${tab}`

const named = (field: Field): string | undefined =>
  'name' in field && typeof field.name === 'string' && field.name ? field.name : undefined

/**
 * Mená polí na najvyššej úrovni dát, ktoré pole zaberá: pomenované pole = jeho meno,
 * nepomenovaný kontajner (`row`, `collapsible`, tabs bez mena) = mená jeho polí.
 */
export const topLevelNames = (field: Field): string[] => {
  const name = named(field)
  if (name) return [name]
  if (field.type === 'tabs') {
    return field.tabs.flatMap((tab) =>
      'name' in tab && tab.name ? [tab.name] : tab.fields.flatMap(topLevelNames),
    )
  }
  return 'fields' in field ? field.fields.flatMap(topLevelNames) : []
}

const isSidebar = (field: Field) =>
  (field.admin as { position?: string } | undefined)?.position === 'sidebar'

/**
 * Záložka každého poľa bočného panela: pole s menom zo `seo` → SEO, ostatné → Stránka.
 * `ui` polia (panel sám) sa preskočia. Vráti mapu cesta → záložka a záložku podľa indexu poľa.
 */
export const sidebarLayout = (
  fields: Field[],
  seo: string[] = [],
): { paths: Record<string, FieldTab>; byIndex: Map<number, FieldTab> } => {
  const paths: Record<string, FieldTab> = {}
  const byIndex = new Map<number, FieldTab>()
  fields.forEach((field, index) => {
    if (!isSidebar(field) || field.type === 'ui') return
    const names = topLevelNames(field)
    if (!names.length) return
    const tab: FieldTab = names.some((name) => seo.includes(name)) ? 'seo' : 'page'
    byIndex.set(index, tab)
    for (const name of names) paths[name] = tab
  })
  return { paths, byIndex }
}

/** Záložka poľa podľa cesty (`cover.image`, `seo.title`, `slug`); pole mimo panela `null`. */
export const tabOfPath = (paths: Record<string, FieldTab>, path: string): FieldTab | null => {
  const head = path.split('.')[0] ?? ''
  return paths[head] ?? null
}

/** Záložky (v poradí tablistu), na ktorých je aspoň jedna neplatná cesta. */
export const tabsWithErrors = (
  paths: Record<string, FieldTab>,
  invalid: Iterable<string>,
): FieldTab[] => {
  const found = new Set<FieldTab>()
  for (const path of invalid) {
    const tab = tabOfPath(paths, path)
    if (tab) found.add(tab)
  }
  return PANEL_TABS.filter((tab): tab is FieldTab => found.has(tab as FieldTab))
}

/** Záložky kolekcie: Stránka vždy, SEO len s poľami, Verzie len s verziami. */
export const panelTabs = ({ seo, versions }: { seo: boolean; versions: boolean }): PanelTab[] =>
  PANEL_TABS.filter((tab) => tab === 'page' || (tab === 'seo' ? seo : versions))
