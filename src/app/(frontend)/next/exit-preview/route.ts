import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

import { previewSlugParam, previewTarget } from '@/lib/preview'

/**
 * Ukončí náhľad konceptu (vypne `draftMode`) a vráti sa na článok (`?slug=`) alebo landing
 * stránku (`?landing=`), inak na `/blog`. Cieľ vždy z overeného slugu.
 * GET, lebo je to obyčajný odkaz v lište náhľadu (web nemá formuláre).
 */
export async function GET(request: Request): Promise<Response> {
  ;(await draftMode()).disable()
  const { kind, slug } = previewSlugParam(new URL(request.url).searchParams)
  redirect(previewTarget(slug, kind) ?? '/blog')
}
