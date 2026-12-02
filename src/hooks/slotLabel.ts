import type { CollectionAfterChangeHook, CollectionBeforeChangeHook } from 'payload'

import { normalizeTime, relId, slotLabel, type Weekday } from '@/lib/schedule'

/** beforeChange na `schedule-slots`: čas na „HH:MM“ a titulok „Po 17:00 · Kurz pre začiatočníkov“. */
export const slotLabelHook: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const weekday = Number(data.weekday ?? originalDoc?.weekday) as Weekday
  const time = normalizeTime(String(data.time ?? originalDoc?.time ?? '')) ?? ''
  if (time) data.time = time

  const trainingId = relId(data.training ?? originalDoc?.training)
  let name = ''
  if (trainingId) {
    const training = await req.payload.findByID({
      collection: 'trainings',
      id: trainingId,
      depth: 0,
      req,
      disableErrors: true,
      select: { name: true },
    })
    name = training?.name ?? ''
  }
  data.label = slotLabel(weekday, time, name)
  return data
}

/** afterChange na `trainings`: po premenovaní tréningu prepočíta titulky jeho slotov. */
export const relabelSlotsHook: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req,
  context,
}) => {
  if (operation !== 'update' || doc.name === previousDoc?.name) return doc
  const { docs } = await req.payload.find({
    collection: 'schedule-slots',
    where: { training: { equals: doc.id } },
    depth: 0,
    pagination: false,
    req,
  })
  for (const slot of docs) {
    await req.payload.update({
      collection: 'schedule-slots',
      id: slot.id,
      data: {},
      depth: 0,
      req,
      context: { ...context, disableRevalidate: true },
    })
  }
  return doc
}
