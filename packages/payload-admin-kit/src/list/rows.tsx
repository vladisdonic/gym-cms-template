'use client'

import { createContext, type ReactNode, useContext, useLayoutEffect, useRef, useState } from 'react'

/**
 * Register riadkov zoznamu: poradie id tak, ako sú na obrazovke (`data-id`
 * riadkov tabuľky Payloadu aj kariet galérie), a aktívny riadok (myš alebo fokus). Klávesové
 * skratky zoznamov (Klávesnica PR 2) sem napoja J/K, X a Esc; výber ostáva v `useSelection()`
 * Payloadu.
 */
export type ListRows = {
  ids: string[]
  active: string | null
  setActive: (id: string | null) => void
  /** Prvok riadku/karty s daným id (pre posun a fokus). */
  element: (id: string) => HTMLElement | null
}

const ListRowsContext = createContext<ListRows | null>(null)

/** Register riadkov, ak je zoznam v pracovnej ploche kitu; inak `null`. */
export const useListRows = () => useContext(ListRowsContext)

const ROW = '[data-id]'

const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i])

/** Id riadkov v kontajneri v poradí DOM (bez vnorených prvkov s `data-id` v peeku a pod.). */
export const rowIds = (root: ParentNode): string[] =>
  [...root.querySelectorAll<HTMLElement>(`tr${ROW}, li${ROW}`)]
    .map((el) => el.dataset.id ?? '')
    .filter(Boolean)

/**
 * Sleduje riadky v `root` (nové dáta, strana, radenie) a aktívny riadok podľa myši a fokusu.
 * Pozorovanie zmien DOM porovná id, takže vlastné prvky mimo riadkov ho nezacyklia.
 */
export function ListRowsProvider({
  children,
  root,
}: {
  children: ReactNode
  /** Kontajner riadkov (prvok zo stavu, nie ref — efekty potomkov bežia pred refom). */
  root: HTMLElement | null
}) {
  const [ids, setIds] = useState<string[]>([])
  const [active, setActive] = useState<string | null>(null)
  const idsRef = useRef(ids)

  useLayoutEffect(() => {
    const el = root
    if (!el) return
    const sync = () => {
      const next = rowIds(el)
      if (!sameIds(next, idsRef.current)) {
        idsRef.current = next
        setIds(next)
        setActive((current) => (current && next.includes(current) ? current : null))
      }
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(el, { childList: true, subtree: true })
    const pick = (event: Event) => {
      const row = (event.target as Element | null)?.closest?.<HTMLElement>(ROW)
      if (row && el.contains(row) && row.dataset.id) setActive(row.dataset.id)
    }
    // Myš mimo zoznamu: aktívny ostane len riadok s fokusom.
    const leave = () => {
      if (!el.contains(document.activeElement)) setActive(null)
    }
    el.addEventListener('pointerover', pick)
    el.addEventListener('focusin', pick)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointerleave', leave)
      observer.disconnect()
      el.removeEventListener('pointerover', pick)
      el.removeEventListener('focusin', pick)
    }
  }, [root])

  // Bez useMemo: lint (React Compiler pravidlá) ho s refom neprijme; provider sa vykresľuje
  // len pri zmene riadkov, aktívneho riadku alebo rodiča.
  const element = (id: string) =>
    root?.querySelector<HTMLElement>(
      `tr[data-id="${CSS.escape(id)}"], li[data-id="${CSS.escape(id)}"]`,
    ) ?? null
  const value: ListRows = { ids, active, setActive, element }

  return <ListRowsContext.Provider value={value}>{children}</ListRowsContext.Provider>
}
