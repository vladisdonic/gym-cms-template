'use client'

import { useDocumentInfo, useFormFields, useFormProcessing, useFormSubmitted } from '@payloadcms/ui'
import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'

import { DocumentPanel } from '../edit/DocumentPanel'
import { REVEAL_EVENT, type RevealDetail } from '../field-focus/dom'
import { useInDrawer } from '../shared/hooks'
import { tabOfPath, tabsWithErrors } from './model'
import { PanelVersions } from './PanelVersions'
import { UsageList } from '../usage/UsageList'
import type { DocPanelKitProps, PanelTab } from './types'

/**
 * Pravý panel dokumentu: segmentové
 * záložky Stránka / SEO / Verzie. Polia bočného panela ostávajú polia Payloadu — CSS skryje
 * tie z neaktívnej záložky (`.kit-panel[data-tab]` cez `:has`), takže autosave aj validácia
 * idú ďalej. Pri chybe po uložení sa panel prepne na záložku s chybou; klik v náhľade
 * (`field-focus`) prepne záložku poľa. Pri novom zázname sa nezobrazí.
 */
export function DocPanel({ kit }: { kit: DocPanelKitProps }) {
  const { id, collectionSlug, savedDocumentData } = useDocumentInfo()
  // Zásuvka (aj zo zoznamu s hĺbkou 1): bez Verzií a „Použité na webe“ (odkazy by z nej odišli).
  const inDrawer = useInDrawer()
  const submitted = useFormSubmitted()
  // Neplatné cesty ako jeden reťazec (selektor vracia primitív → render len pri zmene).
  const invalid = useFormFields(([fields]) =>
    Object.keys(fields)
      .filter((path) => fields[path]?.valid === false)
      .join('\n'),
  )
  const [tab, setTab] = useState<PanelTab>('page')
  const baseId = useId()

  // Vo vnorenom dokumente (drawer) bez verzií — odkazy by viedli preč z rodiča.
  const tabs = inDrawer ? kit.tabs.filter((t) => t !== 'versions') : kit.tabs
  const errorTabs = submitted ? tabsWithErrors(kit.paths, invalid ? invalid.split('\n') : []) : []
  const errorKey = errorTabs.join(',')

  // Neúspešné uloženie: chyba je len na skrytej záložke → prepni na prvú takú. Spúšťa to
  // koniec každého odoslania (aj druhé s rovnakými chybami) aj zmena chýb (server ich môže
  // doplniť až po skončení odoslania). Úprava stavu počas renderu — vzor React
  // „adjusting state when a prop changes“, bez efektu.
  const processing = useFormProcessing()
  const [seen, setSeen] = useState({ processing, errorKey: '' })
  if (seen.processing !== processing || seen.errorKey !== errorKey) {
    const finished = seen.processing && !processing
    setSeen({ processing, errorKey })
    if (
      (finished || seen.errorKey !== errorKey) &&
      errorTabs.length &&
      !(errorTabs as PanelTab[]).includes(tab)
    ) {
      setTab(errorTabs[0] as PanelTab)
    }
  }

  // Klik v náhľade / ⌘K na pole: `revealField` sa pred hľadaním poľa opýta panela.
  useEffect(() => {
    const onReveal = (event: Event) => {
      const { path } = (event as CustomEvent<RevealDetail>).detail ?? {}
      const target = path ? tabOfPath(kit.paths, path) : null
      if (target) flushSync(() => setTab(target))
    }
    window.addEventListener(REVEAL_EVENT, onReveal)
    return () => window.removeEventListener(REVEAL_EVENT, onReveal)
  }, [kit.paths])

  if (!id) return null
  const { labels } = kit
  const single = tabs.length < 2

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const edge = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1
    if (!step && edge < 0) return
    event.preventDefault()
    const index = edge >= 0 ? edge : (tabs.indexOf(tab) + step + tabs.length) % tabs.length
    const next = tabs[index] as PanelTab
    setTab(next)
    document.getElementById(`${baseId}-${next}`)?.focus()
  }

  return (
    <div className="kit-panel" data-tab={tab}>
      {!single && (
        <div
          className="kit-panel__tabs"
          role="tablist"
          aria-label={labels.tabs}
          onKeyDown={onKeyDown}
        >
          {tabs.map((t) => {
            const error = errorTabs.includes(t as never)
            return (
              <button
                key={t}
                id={`${baseId}-${t}`}
                type="button"
                role="tab"
                className="kit-panel__tab"
                aria-selected={t === tab}
                tabIndex={t === tab ? 0 : -1}
                data-error={error || undefined}
                onClick={() => setTab(t)}
              >
                {labels[t]}
                {error && (
                  <span className="kit-panel__error" role="img" aria-label={labels.tabError} />
                )}
              </button>
            )
          })}
        </div>
      )}
      {tab === 'page' && <DocumentPanel kit={{ labels: kit.edit }} />}
      {tab === 'page' && kit.usage && collectionSlug && !inDrawer && (
        <UsageList
          collection={collectionSlug}
          id={id}
          refreshKey={savedDocumentData?.updatedAt}
          kit={kit.usage}
        />
      )}
      {tab === 'versions' && <PanelVersions kit={kit} />}
    </div>
  )
}
