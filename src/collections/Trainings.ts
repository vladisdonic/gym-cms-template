import { kitField, pillCell, toggleCell } from '@gym-cms/admin-kit'
import type { CollectionConfig } from 'payload'

import { contentAccess } from '@/access'
import { slug } from '@/fields/slug'
import { revalidateSiteAfterChange, revalidateSiteAfterDelete } from '@/hooks/revalidateSite'
import { relabelSlotsHook } from '@/hooks/slotLabel'
import { ADMIN } from '@/lib/copy'
import { TRAINING_CATEGORY_COLORS } from '@/lib/schedule'

/** Kategórie = filtre rozvrhu; labely sú zároveň texty kategórie v rozvrhu. */
export const TRAINING_CATEGORIES = [
  { label: 'Všetky úrovne', value: 'mix' },
  { label: 'Začiatočníci', value: 'zac' },
  { label: 'Deti', value: 'deti' },
  { label: 'Ženy', value: 'zeny' },
  { label: 'Sparing a zápas', value: 'fight' },
] as const

/** Kto si môže tréning vybrať ako prvý tréning. */
export const FIRST_TRAINING_AUDIENCES = [
  { label: 'Ja (dospelí)', value: 'adult' },
  { label: 'Ženský tréning', value: 'zena' },
  { label: 'Dieťa do 9 rokov', value: 'kid9' },
  { label: 'Dieťa 10 – 12 rokov', value: 'kid12' },
] as const

export const Trainings: CollectionConfig = {
  slug: 'trainings',
  labels: { singular: 'Tréning', plural: 'Tréningy' },
  admin: {
    group: ADMIN.groups.club,
    useAsTitle: 'name',
    defaultColumns: ['name', 'category', 'firstTrainingAudience', 'showInGroups', 'order'],
    description: 'Skupiny tréningov. Časy sú v kolekcii Rozvrh.',
  },
  defaultSort: 'order',
  access: contentAccess,
  hooks: {
    afterChange: [relabelSlotsHook, revalidateSiteAfterChange],
    afterDelete: [revalidateSiteAfterDelete],
  },
  fields: [
    { name: 'name', label: 'Názov', type: 'text', required: true },
    slug('name'),
    {
      name: 'category',
      label: 'Kategória',
      type: 'select',
      required: true,
      options: [...TRAINING_CATEGORIES],
      admin: {
        description: 'Podľa nej filtruje rozvrh.',
        components: { Cell: pillCell({ colors: TRAINING_CATEGORY_COLORS, editable: true }) },
      },
    },
    {
      name: 'tags',
      label: 'Štítky',
      type: 'array',
      labels: { singular: 'Štítok', plural: 'Štítky' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', label: 'Text', type: 'text', required: true },
            { name: 'hot', label: 'Zvýraznený (červený)', type: 'checkbox' },
          ],
        },
      ],
    },
    { name: 'description', label: 'Popis', type: 'textarea' },
    {
      type: 'row',
      fields: [
        {
          name: 'durationMinutes',
          label: 'Dĺžka (minúty)',
          type: 'number',
          required: true,
          defaultValue: 60,
          min: 15,
          max: 240,
          admin: {
            description: 'Pre koniec udalosti v kalendári.',
            components: { afterInput: [kitField.unit('min')] },
          },
        },
        {
          name: 'order',
          label: 'Poradie',
          type: 'number',
          defaultValue: 0,
          admin: { description: 'Menšie číslo = skôr.', components: kitField.stepper() },
        },
      ],
    },
    {
      name: 'firstTrainingAudience',
      label: 'Ponúknuť na prvý tréning pre',
      type: 'select',
      hasMany: true,
      options: [...FIRST_TRAINING_AUDIENCES],
      admin: {
        description: 'Prázdne = tréning sa na prvý tréning neponúka.',
        components: { Cell: pillCell() },
      },
    },
    {
      name: 'whenOverride',
      label: 'Text „kedy“ (ručne)',
      type: 'text',
      admin: {
        description: 'Prázdne = vypočíta sa z rozvrhu, napr. „Po · St · Pi 17:00“.',
      },
    },
    {
      name: 'showInGroups',
      label: 'Zobraziť v zozname skupín',
      type: 'checkbox',
      defaultValue: true,
      admin: { className: 'kit-switch', components: { Cell: toggleCell({ editable: true }) } },
    },
  ],
}
