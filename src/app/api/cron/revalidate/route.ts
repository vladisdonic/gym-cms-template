import { timingSafeEqual } from 'node:crypto'

import { revalidateSite } from '@/hooks/revalidateSite'

/**
 * Denná revalidácia webu: web je SSG a platnosť rozvrhu, „dnes“ či
 * najbližšie termíny sa počítajú pri generovaní. Vercel cron (`vercel.json`, 23:05 UTC = po
 * polnoci v Bratislave v lete aj v zime) volá GET s `Authorization: Bearer <CRON_SECRET>`.
 * Bez nastaveného `CRON_SECRET` route nič nerobí.
 */
export function GET(request: Request): Response {
  const secret = process.env.CRON_SECRET
  const expected = Buffer.from(`Bearer ${secret ?? ''}`)
  const given = Buffer.from(request.headers.get('authorization') ?? '')
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response('Unauthorized', { status: 401 })
  }
  revalidateSite()
  return Response.json({ revalidated: true })
}
