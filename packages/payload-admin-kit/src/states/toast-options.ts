/** Akcia v toaste („Späť“). */
export type KitToastAction = {
  label: string
  onAction: () => void | Promise<void>
}

export type KitToastOptions = {
  /** Akcia ako textové tlačidlo; toast s ňou ostáva dlhšie. */
  action?: KitToastAction
  /** Milisekundy; predvolene `admin.toast.duration` Payloadu, s akciou aspoň `ACTION_DURATION`. */
  duration?: number
  /** Stabilné ID: nový toast s rovnakým ID nahradí starý (nenakopí sa). */
  id?: string | number
}

/** Toast s akciou ostáva dlhšie, aby sa dal stihnúť (a pri hoveri ho Sonner pozastaví). */
export const ACTION_DURATION = 8000

/** Voľby Sonnera z `KitToastOptions` (čistá funkcia kvôli testom). */
export const toastOptions = ({ action, duration, id }: KitToastOptions = {}) => ({
  ...(id !== undefined ? { id } : {}),
  ...(action || duration !== undefined
    ? { duration: duration ?? (action ? ACTION_DURATION : undefined) }
    : {}),
  ...(action
    ? {
        action: {
          label: action.label,
          onClick: () => {
            void action.onAction()
          },
        },
        classNames: { actionButton: 'kit-toast-action' },
      }
    : {}),
})
