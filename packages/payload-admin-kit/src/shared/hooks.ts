'use client'

/**
 * Spoločné hooky klientskych komponentov kitu: entity adminu s oprávneniami, navigácia
 * s ochranou neuložených zmien a modálny `<dialog>` s návratom fokusu.
 */
import {
  useAuth,
  useConfig,
  useDocumentDrawerContext,
  useEditDepth,
  useRouteTransition,
  useTranslation,
} from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'
import {
  type MouseEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react'

import { type CommandEntityType, entitiesFromConfig, type HrefFn } from '../command/model'
import { navigate } from './navigate'

type Permissions = Partial<
  Record<CommandEntityType, Record<string, Partial<Record<string, unknown>> | undefined>>
>

/**
 * Kolekcie a globaly, ktoré používateľ vidí, `can(typ, slug, operácia)` podľa oprávnení
 * a `href` na cestu v admine.
 */
export const useAdminEntities = () => {
  const { permissions } = useAuth()
  const {
    config: { collections, globals, routes },
  } = useConfig()
  const { i18n } = useTranslation()

  const href = useCallback<HrefFn>(
    (path) => formatAdminURL({ adminRoute: routes.admin, path }),
    [routes.admin],
  )
  const perms = permissions as Permissions | undefined
  const can = useCallback(
    (type: CommandEntityType, slug: string, operation: string) =>
      Boolean(perms?.[type]?.[slug]?.[operation]),
    [perms],
  )
  const entities = useMemo(
    () =>
      entitiesFromConfig({ collections, globals }, (type, slug) => can(type, slug, 'read'), i18n),
    [collections, globals, can, i18n],
  )
  return { entities, can, href, adminRoute: routes.admin }
}

/**
 * Navigácia z kódu (paleta, skratky). Ide cez dočasný odkaz, aby sa Payload pri neuložených
 * zmenách opýtal — `router.push` priamo jeho ochranu obíde (`shared/navigate.ts`). Vráti
 * `false`, keď odchod zastavila ochrana Payloadu.
 */
export const useAdminNavigate = (): ((href: string) => boolean) => {
  const router = useRouter()
  const { startRouteTransition } = useRouteTransition()
  return useCallback(
    (href: string) => navigate(href, (to) => startRouteTransition(() => router.push(to))),
    [router, startRouteTransition],
  )
}

/**
 * Natívny modálny `<dialog>` riadený stavom `open`: `showModal()` s fokusom na `initialFocus`,
 * klik na pozadie zavrie, po zatvorení sa fokus vráti tam, kde bol, a až potom sa zavolá
 * `onClose` (akcia po zatvorení tak nesúperí o fokus s dialógom).
 */
export const useModalDialog = (
  open: boolean,
  { initialFocus, onClose }: { initialFocus?: RefObject<HTMLElement | null>; onClose: () => void },
) => {
  const ref = useRef<HTMLDialogElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.showModal()
      initialFocus?.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, initialFocus])

  // Posledný `onClose` bez opätovného viazania (volá ho udalosť `close`, nie efekt).
  const latestClose = useRef(onClose)
  useLayoutEffect(() => {
    latestClose.current = onClose
  })

  return {
    ref,
    onClose: () => {
      const target = returnFocus.current
      returnFocus.current = null
      if (target?.isConnected) target.focus()
      latestClose.current()
    },
    // Klik na pozadie (::backdrop patrí samotnému <dialog>).
    onClick: (e: MouseEvent<HTMLDialogElement>) => {
      if (e.target === e.currentTarget) ref.current?.close()
    },
  }
}

/** Prázdne odoberanie pre `useSyncExternalStore` s hodnotou, ktorá sa po načítaní nemení. */
export const noSubscribe = () => () => {}

/** `true` v prehliadači po hydratácii, `false` na serveri (bez rozdielu SSR/klient). */
export const useMounted = (): boolean =>
  useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  )

/**
 * Dokument v zásuvke (drawer), nie hlavný dokument stránky. Zásuvka otvorená zo zoznamu má
 * rovnakú hĺbku 1 ako hlavný dokument, preto rozhoduje aj `drawerSlug` z kontextu zásuvky.
 */
export const useInDrawer = (): boolean => {
  const { drawerSlug } = useDocumentDrawerContext()
  return useEditDepth() > 1 || Boolean(drawerSlug)
}
