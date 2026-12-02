import {
  dateCell,
  kitRelation,
  personCell,
  pillCell,
  timeCell,
  toggleCell,
} from '@gym-cms/admin-kit'
import type { CollectionConfig } from 'payload'

import { contentAccess } from '@/access'
import { cancelScheduleEndpoint, newScheduleEndpoint } from '@/endpoints/schedule'
import { revalidateSiteAfterChange, revalidateSiteAfterDelete } from '@/hooks/revalidateSite'
import { slotLabelHook } from '@/hooks/slotLabel'
import { ADMIN, DAYS } from '@/lib/copy'
import { normalizeTime, TIME_ZONE, TRAINING_CATEGORY_COLORS, WEEKDAYS } from '@/lib/schedule'

export const ScheduleSlots: CollectionConfig = {
  slug: 'schedule-slots',
  labels: { singular: 'Termín', plural: 'Rozvrh' },
  admin: {
    group: ADMIN.groups.club,
    useAsTitle: 'label',
    defaultColumns: [
      'weekday',
      'time',
      'training',
      'category',
      'trainer',
      'validFrom',
      'validTo',
      'excludeFromFirstTraining',
    ],
    description:
      'Jeden riadok = jeden tréning v týždni. Nový rozvrh (napr. od septembra) priprav tlačidlom „Nový rozvrh od dátumu“ v zobrazení Týždeň.',
    listSearchableFields: ['label'],
    components: {
      views: {
        list: { Component: '/components/admin/schedule/ScheduleListView#ScheduleListView' },
      },
    },
  },
  defaultSort: ['weekday', 'time'],
  access: contentAccess,
  endpoints: [newScheduleEndpoint, cancelScheduleEndpoint],
  hooks: {
    beforeChange: [slotLabelHook],
    afterChange: [revalidateSiteAfterChange],
    afterDelete: [revalidateSiteAfterDelete],
  },
  fields: [
    {
      name: 'label',
      label: 'Termín',
      type: 'text',
      admin: { hidden: true },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'weekday',
          label: 'Deň',
          type: 'select',
          required: true,
          options: WEEKDAYS.map((d) => ({ label: DAYS.full[d], value: String(d) })),
          admin: { width: '33%' },
        },
        {
          name: 'time',
          label: 'Začiatok',
          type: 'text',
          required: true,
          admin: {
            width: '33%',
            placeholder: '17:00',
            description: 'Formát HH:MM.',
            components: { Cell: timeCell() },
          },
          validate: (value: unknown) =>
            (typeof value === 'string' && normalizeTime(value) !== null) ||
            'Zadaj čas vo formáte HH:MM, napr. 17:00.',
        },
        // Hover karta: názov a popis tréningu, počet termínov.
        kitRelation.hover(
          {
            name: 'training',
            label: 'Tréning',
            type: 'relationship',
            relationTo: 'trainings',
            required: true,
            admin: { width: '34%' },
          },
          { subtitle: 'description' },
        ),
      ],
    },
    {
      // Len stĺpec v zozname (UI pole nie je v DB): kategória prepojeného tréningu.
      name: 'category',
      label: 'Kategória',
      type: 'ui',
      admin: {
        components: {
          Cell: pillCell({ colors: TRAINING_CATEGORY_COLORS, from: 'training.category' }),
        },
      },
    },
    // Hover karta: fotka, meno, rola a počet termínov trénera.
    kitRelation.hover(
      {
        name: 'trainer',
        label: 'Tréner',
        type: 'relationship',
        relationTo: 'trainers',
        admin: { components: { Cell: personCell({ imagePath: 'photo.image', editable: true }) } },
      },
      { image: 'photo.image', subtitle: 'role' },
    ),
    {
      type: 'row',
      fields: [
        {
          name: 'validFrom',
          label: 'Platné od',
          type: 'date',
          required: true,
          admin: {
            date: { pickerAppearance: 'dayOnly', displayFormat: 'd. M. yyyy' },
            components: { Cell: dateCell({ timeZone: TIME_ZONE, editable: true }) },
          },
        },
        {
          name: 'validTo',
          label: 'Platné do',
          type: 'date',
          admin: {
            date: { pickerAppearance: 'dayOnly', displayFormat: 'd. M. yyyy' },
            description: 'Prázdne = bez konca.',
            components: { Cell: dateCell({ timeZone: TIME_ZONE, editable: true }) },
          },
        },
      ],
    },
    {
      name: 'excludeFromFirstTraining',
      label: 'Neponúkať na prvý tréning',
      type: 'checkbox',
      admin: {
        className: 'kit-switch',
        description: 'Termín sa nezobrazí vo výbere prvého tréningu (napr. ranný 7:00 Ranný Mix).',
        components: { Cell: toggleCell({ editable: true }) },
      },
    },
    { name: 'note', label: 'Poznámka', type: 'text' },
  ],
}
