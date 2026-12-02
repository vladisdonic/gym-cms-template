import { kitField, personCell } from '@gym-cms/admin-kit'
import type { CollectionConfig } from 'payload'

import { contentAccess } from '@/access'
import { imageRef } from '@/fields/imageRef'
import { revalidateSiteAfterChange, revalidateSiteAfterDelete } from '@/hooks/revalidateSite'
import { ADMIN } from '@/lib/copy'

export const Trainers: CollectionConfig = {
  slug: 'trainers',
  labels: { singular: 'Tréner', plural: 'Tréneri' },
  admin: {
    group: ADMIN.groups.club,
    useAsTitle: 'name',
    defaultColumns: ['name', 'role', 'fighter', 'order'],
    description: 'Zoznam v kapitole 02 „Tréneri“ na úvodnej stránke.',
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
          name: 'name',
          label: 'Meno',
          type: 'text',
          required: true,
          admin: { components: { Cell: personCell({ imagePath: 'photo.image' }) } },
        },
        { name: 'role', label: 'Rola', type: 'text', required: true },
      ],
    },
    imageRef({ name: 'photo', label: 'Fotka' }),
    {
      name: 'fighter',
      label: 'Je aj zápasník',
      type: 'relationship',
      relationTo: 'fighters',
      admin: { components: { Cell: personCell({ imagePath: 'photo.image', editable: true }) } },
    },
    {
      name: 'order',
      label: 'Poradie',
      type: 'number',
      defaultValue: 0,
      admin: { components: kitField.stepper() },
    },
  ],
}
