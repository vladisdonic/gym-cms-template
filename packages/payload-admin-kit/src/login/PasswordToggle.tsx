'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

import { noSubscribe } from '../shared/hooks'
import { KitIcon } from '../shared/icons'

/** Pole hesla Payloadu; snímka sa číta aj po vykreslení formulára (nie len pri hydratácii). */
const findPasswordInput = () =>
  document.querySelector<HTMLInputElement>('.login__form #field-password')

export type PasswordToggleKitProps = {
  labels: { show: string; hide: string }
}

/**
 * Tlačidlo „Zobraziť heslo“ v poli hesla prihlásenia.
 * Formulár je Payloadu, preto sa tlačidlo vloží portálom do obalu jeho poľa a prepína atribút
 * `type`. Payload ho pri písaní vráti na `password`, preto ho pozorovateľ udrží podľa voľby.
 */
export function PasswordToggle({ kit }: { kit: PasswordToggleKitProps }) {
  const input = useSyncExternalStore(noSubscribe, findPasswordInput, () => null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!input) return
    const wanted = shown ? 'text' : 'password'
    // Zmena `type` vráti vo Firefoxe a Safari kurzor na začiatok → posledný výber sa obnoví
    let selection: [number, number] | null = null
    const remember = () => {
      if (input.selectionStart !== null && input.selectionEnd !== null) {
        selection = [input.selectionStart, input.selectionEnd]
      }
    }
    const keep = () => {
      if (input.getAttribute('type') === wanted) return
      input.setAttribute('type', wanted)
      if (selection && document.activeElement === input) input.setSelectionRange(...selection)
    }
    keep()
    const events = ['input', 'keyup', 'mouseup', 'select'] as const
    for (const event of events) input.addEventListener(event, remember)
    const observer = new MutationObserver(keep)
    observer.observe(input, { attributes: true, attributeFilter: ['type'] })
    return () => {
      observer.disconnect()
      for (const event of events) input.removeEventListener(event, remember)
    }
  }, [input, shown])

  const host = input?.parentElement
  if (!input || !host) return null

  return createPortal(
    <button
      type="button"
      className="kit-password-toggle"
      aria-label={shown ? kit.labels.hide : kit.labels.show}
      aria-pressed={shown}
      aria-controls={input.id}
      onClick={() => setShown((value) => !value)}
    >
      <KitIcon name={shown ? 'eye-off' : 'eye'} />
    </button>,
    host,
  )
}
