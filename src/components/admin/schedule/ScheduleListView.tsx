import { listClientProps } from '@gym-cms/admin-kit/rsc'
import type { ListViewClientProps, ListViewServerPropsOnly } from 'payload'

import { toSlots, zonedDay } from '@/lib/schedule'

import { ScheduleView } from './ScheduleView'

type Props = ListViewClientProps & ListViewServerPropsOnly

/**
 * List view kolekcie Rozvrh: prepínač Týždeň / Tabuľka nad zoznamom Payloadu. Týždeň potrebuje
 * celý rozvrh (zoznam Payloadu má stránkovanie a hľadanie), preto vlastný dotaz bez stránkovania
 * s oprávneniami prihláseného. Tabuľka je nezmenený zoznam Payloadu (hromadné akcie, filtre).
 */
export async function ScheduleListView(props: Props) {
  const { payload, user } = props

  const { docs } = await payload.find({
    collection: 'schedule-slots',
    depth: 1,
    pagination: false,
    sort: ['weekday', 'time'],
    select: {
      weekday: true,
      time: true,
      training: true,
      trainer: true,
      validFrom: true,
      validTo: true,
      excludeFromFirstTraining: true,
      note: true,
    },
    populate: {
      trainings: { name: true, slug: true, category: true, durationMinutes: true, order: true },
      trainers: { name: true },
    },
    overrideAccess: false,
    user,
  })

  const slots = toSlots(docs)
  return (
    <ScheduleView
      {...listClientProps(props)}
      slots={slots}
      skipped={docs.length - slots.length}
      today={zonedDay(new Date())}
    />
  )
}
