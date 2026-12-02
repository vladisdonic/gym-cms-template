'use client'

import { toast } from '@payloadcms/ui'

import { type KitToastOptions, toastOptions } from './toast-options'

export { ACTION_DURATION, type KitToastAction, type KitToastOptions } from './toast-options'

/**
 * Notifikácie kitu: ten istý zásobník ako notifikácie Payloadu (Sonner, jeden roh, najviac
 * 3 naraz, vzhľad zo `styles/states.css`), navyše s akciou. Použitie z klientskeho kódu:
 * `kitToast.success('Zmazané', { action: { label: 'Späť', onAction: undo } })`.
 */
export const kitToast = {
  success: (message: string, options?: KitToastOptions) =>
    toast.success(message, toastOptions(options)),
  info: (message: string, options?: KitToastOptions) => toast.info(message, toastOptions(options)),
  error: (message: string, options?: KitToastOptions) =>
    toast.error(message, toastOptions(options)),
  dismiss: (id?: string | number) => toast.dismiss(id),
}
