'use client'

import { useEffect, useState } from 'react'

import { KitIcon } from '../shared/icons'
import { defaultErrorLabels } from './labels'
import { errorCode } from './model'
import type { AdminKitErrorLabels } from './types'

/**
 * Chyba načítania. Projekt ju vráti z `error.tsx` v
 * `src/app/(payload)/admin/[[...segments]]/` — Next.js ju ukáže namiesto stránky adminu,
 * keď server alebo render zlyhá. `retry` je prop `error.tsx` (Next 16).
 */
export function ErrorState({
  error,
  retry,
  labels,
}: {
  error: unknown
  retry: () => void
  labels?: Partial<AdminKitErrorLabels>
}) {
  const text = { ...defaultErrorLabels, ...labels }
  const digest =
    error instanceof Error && 'digest' in error && typeof error.digest === 'string'
      ? error.digest
      : undefined
  const [at] = useState(() => new Date())
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="kit-error-page">
      <div className="kit-state kit-state--error" role="alert">
        <span className="kit-state__icon" aria-hidden="true">
          <KitIcon name="warning" />
        </span>
        <h1 className="kit-state__title">{text.title}</h1>
        <p className="kit-state__text">{text.text}</p>
        <div className="kit-state__actions">
          <button type="button" className="kit-state__btn" onClick={() => retry()}>
            <KitIcon name="refresh" />
            {text.retry}
          </button>
        </div>
        {/* Čas sa na serveri a v prehliadači môže líšiť o sekundu */}
        <code className="kit-state__code" suppressHydrationWarning>
          {errorCode(text.code, digest, at)}
        </code>
      </div>
    </main>
  )
}
