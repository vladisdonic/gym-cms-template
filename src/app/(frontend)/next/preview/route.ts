import { draftMode, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { PREVIEW_ERRORS } from '@/lib/copy'
import { getPayloadClient } from '@/lib/payload'
import {
  cleanSlug,
  pagePreviewTarget,
  type PreviewKind,
  previewSlugParam,
  previewTarget,
} from '@/lib/preview'

/** Dokument náhľadu podľa druhu: kolekcia a texty chýb. */
const DOCS = {
  post: {
    collection: 'posts',
    invalid: PREVIEW_ERRORS.invalidPost,
    notFound: PREVIEW_ERRORS.postNotFound,
  },
  landing: {
    collection: 'pages',
    invalid: PREVIEW_ERRORS.invalidPage,
    notFound: PREVIEW_ERRORS.pageNotFound,
  },
} as const satisfies Record<PreviewKind, object>

/**
 * Náhľad konceptu: tlačidlo „Náhľad“ v adminovi otvorí `/next/preview?slug=…`, živý
 * náhľad stránky (A4) `/next/preview?page=<global>`, landing stránky
 * `/next/preview?landing=<slug>`. Zapne Next `draftMode` len prihlásenému používateľovi Payloadu
 * (cookie `payload-token` z adminu na tej istej doméne) — bez zdieľaného tajomstva v URL, takže
 * netreba novú env premennú. Presmeruje vždy na cestu poskladanú z overeného slugu alebo z mapy
 * stránok, nikdy na adresu z parametra.
 */
export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams
  const page = params.get('page')
  const { kind, slug } = previewSlugParam(params)
  const doc = page === null ? DOCS[kind] : null
  const target = doc ? previewTarget(slug, kind) : pagePreviewTarget(page)
  if (!target) {
    return new Response(doc?.invalid ?? PREVIEW_ERRORS.invalidPage, { status: 400 })
  }

  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return new Response(PREVIEW_ERRORS.unauthorized, { status: 401 })

  if (doc) {
    // Najnovšia verzia (aj nepublikovaný koncept), ako ju vidí prihlásený používateľ (`read`).
    const { docs } = await payload.find({
      collection: doc.collection,
      draft: true,
      depth: 0,
      limit: 1,
      select: { slug: true },
      where: { slug: { equals: cleanSlug(slug) } },
      user,
      overrideAccess: false,
    })
    if (!docs.length) return new Response(doc.notFound, { status: 404 })
  }

  ;(await draftMode()).enable()
  redirect(target)
}
