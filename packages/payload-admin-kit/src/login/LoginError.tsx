'use client'

import { toast, useConfig } from '@payloadcms/ui'
import { isValidElement, type ReactNode, useEffect, useState } from 'react'

import { KitIcon } from '../shared/icons'
import { lockHint, type LoginErrorKitProps } from './model'

/**
 * Chyba prihlásenia ako pruh `role="alert"` pod formulárom namiesto
 * notifikácie. Formulár prihlásenia je Payloadu a chybu hlási cez `toast.error` (Sonner);
 * kým je prihlásenie otvorené, kit ho presmeruje sem a pri odchode vráti pôvodný.
 * Veta o zamknutí účtu je z `auth` kolekcie používateľov v klientskom configu Payloadu
 * (`maxLoginAttempts`, `lockTime` po doplnení predvolených hodnôt) a pridá sa len k odpovedi
 * servera (element `FieldErrorsToast`), nie k validácii formulára pred odoslaním (text).
 */
export function LoginError({ kit }: { kit: LoginErrorKitProps }) {
  const { config } = useConfig()
  // `id` sa mení s každou chybou → pruh sa vloží znova a čítačka ohlási aj rovnakú chybu
  const [error, setError] = useState<{ id: number; message: ReactNode; server: boolean }>()

  useEffect(() => {
    const original = toast.error
    // Payload posiela text alebo element (FieldErrorsToast s hláškou servera).
    toast.error = ((text: unknown) => {
      const server = isValidElement(text)
      setError((prev) => ({
        id: (prev?.id ?? 0) + 1,
        message: server ? text : String(text ?? ''),
        server,
      }))
      return 0
    }) as typeof toast.error
    return () => {
      toast.error = original
    }
  }, [])

  if (!error) return null
  const auth = config.collections?.find((c) => c.slug === config.admin?.user)?.auth
  const hint = error.server ? lockHint(kit, auth?.maxLoginAttempts, auth?.lockTime) : ''
  return (
    <div key={error.id} className="kit-login-error" role="alert">
      <KitIcon name="alert" />
      <span>
        <strong>{kit.title}:</strong>{' '}
        <span className="kit-login-error__message">{error.message}</span>
        {hint ? ` ${hint}` : ''}
      </span>
    </div>
  )
}
