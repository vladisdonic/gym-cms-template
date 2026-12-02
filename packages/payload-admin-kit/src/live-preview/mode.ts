import { useSyncExternalStore } from 'react'

/**
 * Režim otvoreného náhľadu. Zdieľa ho
 * prepínač v lište dokumentu (`edit/WritingToggle`) a rám náhľadu; Payload si pamätá len to,
 * či je náhľad otvorený. Stav platí do obnovenia stránky.
 */
export type PreviewMode = 'split' | 'only'

let mode: PreviewMode = 'split'
const listeners = new Set<() => void>()

export const getPreviewMode = (): PreviewMode => mode

export const setPreviewMode = (next: PreviewMode): void => {
  if (next === mode) return
  mode = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const usePreviewMode = (): PreviewMode =>
  useSyncExternalStore(subscribe, getPreviewMode, () => 'split')
