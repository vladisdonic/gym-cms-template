import { kitField } from '@gym-cms/admin-kit'
import type { CollectionConfig } from 'payload'

import { contentAccess } from '@/access'
import { imageRef } from '@/fields/imageRef'
import { revalidateSiteAfterChange, revalidateSiteAfterDelete } from '@/hooks/revalidateSite'
import { ADMIN } from '@/lib/copy'

export const TimelineEntries: CollectionConfig = {
  slug: 'timeline-entries',
  labels: { singular: 'Míľnik', plural: 'Časová os' },
  admin: {
    group: ADMIN.groups.club,
    useAsTitle: 'title',
    defaultColumns: ['label', 'title', 'order'],
    description: 'Sekcia 04 „Časová os“. Posledný míľnik podľa poradia má pulzujúcu bodku (dnes).',
  },
  defaultSort: 'order',
  access: contentAccess,
  hooks: {
    afterChange: [revalidateSiteAfterChange],
    afterDelete: [revalidateSiteAfterDelete],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'label',
          label: 'Rok alebo obdobie',
          type: 'text',
          required: true,
          admin: { placeholder: '2016–17' },
        },
        { name: 'title', label: 'Titulok', type: 'text', required: true },
      ],
    },
    { name: 'text', label: 'Text', type: 'textarea', required: true },
    imageRef({
      name: 'photo',
      label: 'Fotka',
      description: 'Popiska fotky, napr. „Telocvičňa 1/6“.',
    }),
    {
      name: 'order',
      label: 'Poradie',
      type: 'number',
      defaultValue: 0,
      admin: { components: kitField.stepper() },
    },
  ],
}
