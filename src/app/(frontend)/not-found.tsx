import type { Metadata } from 'next'
import React from 'react'

import { NotFoundView } from '@/components/layout/NotFoundView'
import { NOT_FOUND } from '@/lib/copy'
import { getSite } from '@/lib/queries'
import { notFoundMetadata } from '@/lib/seo'

/**
 * 404 pre `notFound()` v stránke (neznámy článok). Next 16 ju pri dynamickom vykreslení
 * dokreslí až na klientovi (`<html id="__next_error__">`, status 404 a `noindex` sedia) —
 * neznáme URL preto rieši `app/global-not-found.tsx` s plným HTML zo servera.
 */
export async function generateMetadata(): Promise<Metadata> {
  return notFoundMetadata(await getSite(), NOT_FOUND.eyebrow, NOT_FOUND.text)
}

export default async function NotFound() {
  return <NotFoundView site={await getSite()} />
}
