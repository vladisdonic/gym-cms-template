import type { NextRequest } from 'next/server'

import { toFirstTrainingSlots } from '@/lib/firstTraining'
import { firstTrainingIcs, ICS_FILENAME } from '@/lib/ics'
import { getFirstTrainingPage } from '@/lib/queries'

/**
 * `GET /prvy-trening/kalendar.ics?slot=<id>&date=YYYY-MM-DD` — udalosť prvého
 * tréningu na stiahnutie. Bezstavové, nič neukladá; termín sa overí proti rozvrhu z CMS.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const { page, slots, closures } = await getFirstTrainingPage()
  const result = firstTrainingIcs({
    slot: params.get('slot'),
    date: params.get('date'),
    slots: toFirstTrainingSlots(slots),
    closures,
    texts: page.ics,
  })
  if (result.status !== 200) {
    return new Response(result.body, {
      status: result.status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  }
  return new Response(result.body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${ICS_FILENAME}"`,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
