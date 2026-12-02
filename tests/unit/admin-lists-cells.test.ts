import { describe, expect, it } from 'vitest'

import { editableCellFields } from '../../packages/payload-admin-kit/src/list/peekFields'
import { Fighters } from '@/collections/Fighters'
import { Posts } from '@/collections/Posts'
import { ScheduleSlots } from '@/collections/ScheduleSlots'
import { Trainers } from '@/collections/Trainers'
import { Trainings } from '@/collections/Trainings'

// Úprava v bunke: endpoint kit/patch pustí len polia s bunkou kitu
// `editable: true`. Obaly polí (napr. kitRelation.hover zo Záznamu) ju nesmú stratiť.

describe('editovateľné bunky zoznamov', () => {
  it('Rozvrh: tréner aj po hover karte, platnosť a prvý tréning', () => {
    expect(editableCellFields(ScheduleSlots.fields).sort()).toEqual(
      ['excludeFromFirstTraining', 'trainer', 'validFrom', 'validTo'].sort(),
    )
  })

  it('ostatné kolekcie pracovnej plochy', () => {
    expect(editableCellFields(Posts.fields).sort()).toEqual(
      ['category', 'featured', 'publishedAt'].sort(),
    )
    expect(editableCellFields(Fighters.fields)).toEqual(['active'])
    expect(editableCellFields(Trainers.fields)).toEqual(['fighter'])
    expect(editableCellFields(Trainings.fields).sort()).toEqual(['category', 'showInGroups'])
  })
})
