'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useSyncExternalStore } from 'react'

// Samostatné chunky: frontend layout tento komponent importuje vždy, kód náhľadu sa stiahne
// až pri vykreslení (len v draftMode), verejný web ho nenačíta.
const RefreshRouteOnSave = dynamic(
  () => import('@payloadcms/live-preview-react').then((mod) => mod.RefreshRouteOnSave),
  { ssr: false },
)
const FieldFocusPreview = dynamic(
  () => import('@gym-cms/admin-kit/preview').then((mod) => mod.FieldFocusPreview),
  { ssr: false },
)

const subscribe = () => () => {}

/**
 * Nástroje živého náhľadu z adminu (iframe na tej istej doméne, preto origin adminu = origin
 * stránky). Vkladá ho frontend layout len v draftMode.
 * - A4: po uložení dokumentu (pri článkoch po každom autosave konceptu, pri stránkach po
 *   „Uložiť“) Payload pošle správu a stránka sa prerenderuje (`router.refresh`).
 * - A5: texty s `data-field` (`src/lib/fieldFocus.ts`) dostanú rámik so štítkom poľa, klik
 *   otvorí pole v admine.
 */
export function DraftPreview() {
  const router = useRouter()
  // Na serveri prázdny (komponent nič nevykresľuje).
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => '',
  )
  if (!origin) return null
  return (
    <>
      <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={origin} />
      <FieldFocusPreview adminOrigin={origin} />
    </>
  )
}
