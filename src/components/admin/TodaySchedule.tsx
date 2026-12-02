import type { AdminKitWidgetProps } from '@gym-cms/admin-kit'
import { DashboardCard, DashboardRow, DashboardRows, DashboardTag } from '@gym-cms/admin-kit/rsc'

import { ADMIN, CATEGORY_LABELS, DAYS } from '@/lib/copy'
import { toSlots, TRAINING_CATEGORY_COLORS } from '@/lib/schedule'

import { todaySchedule } from './today'

/**
 * Widget prehľadu adminu „Dnes v rozvrhu“: dnešné termíny podľa platného rozvrhu,
 * práve prebiehajúci tréning zvýraznený. Do prehľadu ho pridáva `adminKit({ dashboard })`.
 */
export async function TodaySchedule({ payload, req, now }: AdminKitWidgetProps) {
  // Len polia, ktoré `toSlots` a karta čítajú (`SlotDoc`): tréning a tréner bez textov,
  // fotiek a publika prvého tréningu, zo stránky Tréningy len dni bez tréningu.
  const [{ docs }, page] = await Promise.all([
    payload.find({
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
        trainings: {
          name: true,
          slug: true,
          category: true,
          durationMinutes: true,
          order: true,
        },
        trainers: { name: true },
      },
      req,
    }),
    payload.findGlobal({ slug: 'trainings-page', depth: 0, select: { closures: true }, req }),
  ])

  const today = todaySchedule(toSlots(docs), new Date(now), page.closures ?? [])

  return (
    <DashboardCard title={ADMIN.today.title} aside={DAYS.full[today.weekday]}>
      {today.closure ? (
        <p className="kit-card__empty">{today.closure.note ?? ADMIN.today.closed}</p>
      ) : today.rows.length === 0 ? (
        <p className="kit-card__empty">{ADMIN.today.empty}</p>
      ) : (
        <DashboardRows>
          {today.rows.map(({ slot, state }) => (
            <DashboardRow
              key={slot.id}
              time={slot.time}
              title={slot.training.name}
              state={state}
              aside={
                <DashboardTag tone={TRAINING_CATEGORY_COLORS[slot.training.category]}>
                  {CATEGORY_LABELS[slot.training.category]}
                </DashboardTag>
              }
            />
          ))}
        </DashboardRows>
      )}
    </DashboardCard>
  )
}
