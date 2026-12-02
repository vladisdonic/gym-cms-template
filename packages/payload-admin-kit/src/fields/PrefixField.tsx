import { SlugField, TextField } from '@payloadcms/ui'
import type { CSSProperties } from 'react'
import type { ClientField, Payload, TextFieldClient } from 'payload'

import { prefixText } from './model'
import type { PrefixFieldProps } from './types'

type Props = PrefixFieldProps & {
  /** Payload podá server komponentu v `field` serverový config; klientsky je v `clientField`. */
  clientField: ClientField
  path: string
  readOnly?: boolean
  schemaPath?: string
  /** Z `slugField()` Payloadu — pole je slug, vykreslí sa jeho `SlugField`. */
  useAsSlug?: string
  payload: Payload
}

/** Doména z options kitu (`brand.domain`), uložená pluginom do `config.custom.adminKit`. */
const brandDomain = (payload: Payload): string | undefined => {
  const kit = (payload.config.custom as { adminKit?: { domain?: string } } | undefined)?.adminKit
  return kit?.domain
}

/**
 * Textové pole alebo slug s prefixom URL. Server komponent:
 * doménu číta z configu, pôvodné pole Payloadu obalí `.kit-prefix` a text prefixu podá cez
 * `--kit-prefix` (CSS ho vykreslí v `::before` pred inputom). `SlugField` Payloadu
 * `beforeInput` nevykresľuje, preto prefix nie je komponent v poli.
 */
export function PrefixField({
  clientField,
  path,
  readOnly,
  schemaPath,
  useAsSlug,
  payload,
  prefixPath,
  prefixText: text,
}: Props) {
  const style = {
    '--kit-prefix': JSON.stringify(text ?? prefixText(brandDomain(payload), prefixPath)),
  } as CSSProperties
  const textField = clientField as TextFieldClient
  return (
    <div className="kit-prefix" style={style}>
      {useAsSlug ? (
        <SlugField field={textField} path={path} useAsSlug={useAsSlug} />
      ) : (
        <TextField field={textField} path={path} readOnly={readOnly} schemaPath={schemaPath} />
      )}
    </div>
  )
}
