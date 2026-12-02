import React from 'react'

import { PageHeroView } from '@/components/layout/PageHeroView'
import { Btn } from '@/components/ui'
import { TRAINING_FORMS, TRAININGS_PAGE } from '@/lib/copy'
import { plural, type WeekTotals } from '@/lib/schedule'
import type { FieldFn } from '@/lib/fieldFocus'
import type { TrainingsPage } from '@/payload-types'

const S = TRAININGS_PAGE.stats

/** Hlavička `.ph`; štatistiky sú vypočítané z aktívneho rozvrhu. */
export function PageHero({
  hero,
  totals,
  field,
}: {
  hero: TrainingsPage['hero']
  totals: WeekTotals
  /** `data-field` v náhľade (A5), relatívne k záložke `hero`. */
  field?: FieldFn
}) {
  const stats = [
    { value: String(totals.total), label: `${plural(totals.total, TRAINING_FORMS)} ${S.weekly}` },
    { value: String(totals.groups), label: plural(totals.groups, S.groupForms) },
    ...(totals.earliest ? [{ value: totals.earliest, label: S.earliest }] : []),
  ]
  return (
    <PageHeroView
      crumbHome={TRAININGS_PAGE.crumbHome}
      crumb={hero.crumb}
      thai={hero.thai}
      title={hero.title}
      lede={hero.lede}
      headingId="h-treningy"
      image={hero.image}
      field={field}
      stats={stats}
      buttons={
        <>
          <Btn href="#rozvrh" solid arrow="↓" {...field?.('primaryLabel')}>
            {hero.primaryLabel}
          </Btn>
          <Btn href="/prvy-trening" {...field?.('secondaryLabel')}>
            {hero.secondaryLabel}
          </Btn>
        </>
      }
    />
  )
}
