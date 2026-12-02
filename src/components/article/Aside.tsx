'use client'

import React, { useEffect, useRef, useState } from 'react'

import { ARTICLE } from '@/lib/copy'
import type { FieldAttrs } from '@/lib/fieldFocus'

type Props = {
  event?: string | null
  /** „03. 10. 2026“ alebo `dateLabel` z CMS. */
  date: string
  author?: string | null
  /** Absolútna adresa článku (kopírovanie, Facebook sharer). */
  url: string
  facebookHref: string
  /** `data-field` hodnôt v náhľade z adminu (A5); vypočíta server, sem prídu hotové atribúty. */
  fields?: Partial<Record<'event' | 'date' | 'author', FieldAttrs>>
}

const COPIED_MS = 2000

/**
 * Bok článku `.art-aside`: podujatie, dátum, autor a zdieľanie.
 * Prázdne riadky sa nezobrazia. „Kopírovať odkaz“ cez Clipboard API s hlásením pre čítačku,
 * Facebook = verejný sharer (nepotrebuje `site.social.facebook`).
 */
export function Aside({ event, date, author, url, facebookHref, fields }: Props) {
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setStatus(ARTICLE.aside.copiedStatus)
    } catch {
      setCopied(false)
      setStatus(ARTICLE.aside.copyFailedStatus)
    }
    timer.current = setTimeout(() => {
      setCopied(false)
      setStatus('')
    }, COPIED_MS)
  }

  const rows = [
    { label: ARTICLE.aside.event, value: event?.trim(), field: fields?.event },
    { label: ARTICLE.aside.date, value: date, field: fields?.date },
    { label: ARTICLE.aside.author, value: author?.trim(), field: fields?.author },
  ].filter((r) => r.value)

  return (
    <aside className="art-aside" aria-label={ARTICLE.aside.label}>
      {rows.map((r) => (
        <div className="row" key={r.label}>
          <span className="m">{r.label}</span>
          <span className="art-aside-v" {...r.field}>
            {r.value}
          </span>
        </div>
      ))}
      <span className="m" id="art-share">
        {ARTICLE.aside.share}
      </span>
      <div className="share" role="group" aria-labelledby="art-share">
        <button type="button" className="opt" onClick={copy}>
          {copied ? ARTICLE.aside.copied : ARTICLE.aside.copy}
        </button>
        <a
          className="opt share-fb"
          href={facebookHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ARTICLE.aside.facebookLabel}
        >
          {ARTICLE.aside.facebook}
        </a>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </aside>
  )
}
