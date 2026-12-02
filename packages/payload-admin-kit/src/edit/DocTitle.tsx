'use client'

import {
  FieldError,
  useDocumentInfo,
  useField,
  useFormFields,
  useTranslation,
} from '@payloadcms/ui'
import type { TextFieldClientProps, Validate } from 'payload'
import { type KeyboardEvent, useLayoutEffect, useRef } from 'react'

import { translate } from '../shared/text'
import { formatDocDate } from './meta'
import { docUrl, oneLine } from './model'
import type { AdminKitEditLabels, AdminKitWritingUrl } from './types'

/** Props z pluginu (`admin.components.Field` titulku → `clientProps.kit`). */
export type DocTitleKitProps = {
  /** Trieda režimu písania (`kit-writing__title`). */
  className: string
  domain?: string
  url?: AdminKitWritingUrl
  labels: Pick<AdminKitEditLabels, 'edited' | 'untitled'>
}

/** Výška textarea podľa obsahu (titulok sa zalomí ako nadpis, nescrolluje vodorovne). */
const fit = (el: HTMLTextAreaElement | null) => {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

/**
 * Titulok dokumentu. Textové pole Payloadu je
 * `<input>` a dlhý titulok by ušiel doprava, preto textarea na jeden odsek: Enter nič
 * nevloží, vložené nové riadky sú medzery — hodnota ostáva jednoriadkový text.
 * Pod ním adresa dokumentu a čas poslednej úpravy.
 */
export function DocTitle({
  field,
  path: pathFromProps,
  readOnly,
  validate,
  kit,
}: TextFieldClientProps & { kit: DocTitleKitProps }) {
  const { i18n } = useTranslation()
  const path = pathFromProps ?? field.name
  const { value, setValue, showError, errorMessage, disabled } = useField<string>({
    potentiallyStalePath: path,
    validate: validate as Validate | undefined,
  })
  const slugPath = kit.url ? (kit.url.slug ?? 'slug') : undefined
  const slug = useFormFields(([fields]) => (slugPath ? fields[slugPath]?.value : undefined))
  const { savedDocumentData } = useDocumentInfo()
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => fit(ref.current), [value])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    // Zmena šírky stĺpca (náhľad, bočný panel, otočenie telefónu) zmení počet riadkov.
    const observer = new ResizeObserver(() => fit(el))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const id = `field-${path.replace(/\./g, '__')}`
  const label = translate(field.label ?? field.name, i18n)
  const url = slugPath ? docUrl(kit.domain, kit.url?.prefix, slug) : null
  const edited = formatDocDate(savedDocumentData?.updatedAt, {
    locale: i18n.language || 'sk',
    time: true,
  })
  const locked = Boolean(readOnly || disabled || field.admin?.readOnly)

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') e.preventDefault()
  }

  return (
    <div
      className={[
        'field-type',
        'text',
        'kit-doc-title',
        kit.className,
        showError && 'error',
        locked && 'read-only',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <label className="field-label kit-doc-title__label" htmlFor={id}>
        {label}
        {field.required && (
          <span className="required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <div className="kit-doc-title__wrap">
        <FieldError path={path} showError={showError} message={errorMessage} />
        <textarea
          ref={ref}
          id={id}
          name={path}
          className="kit-doc-title__input"
          rows={1}
          value={value ?? ''}
          placeholder={kit.labels.untitled}
          readOnly={locked}
          aria-required={field.required || undefined}
          aria-invalid={showError || undefined}
          onChange={(e) => setValue(oneLine(e.target.value))}
          onKeyDown={onKeyDown}
        />
      </div>
      {(url || edited) && (
        <div className="kit-doc-title__meta">
          {url && (
            <span className="kit-doc-title__url">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M6.75 9.25a2.75 2.75 0 0 0 3.9 0l2-2a2.75 2.75 0 0 0-3.9-3.9l-.6.6M9.25 6.75a2.75 2.75 0 0 0-3.9 0l-2 2a2.75 2.75 0 0 0 3.9 3.9l.6-.6" />
              </svg>
              {url}
            </span>
          )}
          {edited && (
            <span className="kit-doc-title__edited">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="8" r="6" />
                <path d="M8 4.75V8l2.25 1.5" />
              </svg>
              {kit.labels.edited} {edited}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
