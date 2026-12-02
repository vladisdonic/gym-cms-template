import { kitField, toggleCell } from '@gym-cms/admin-kit'
import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import { contentAccess } from '@/access'
import { imageRef } from '@/fields/imageRef'
import { revalidateSiteAfterChange, revalidateSiteAfterDelete } from '@/hooks/revalidateSite'
import { ADMIN } from '@/lib/copy'

const setFullName: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const first = data.firstName ?? originalDoc?.firstName ?? ''
  const last = data.lastName ?? originalDoc?.lastName ?? ''
  data.fullName = `${first} ${last}`.trim()
  return data
}

export const Fighters: CollectionConfig = {
  slug: 'fighters',
  labels: { singular: 'Zápasník', plural: 'Zápasníci' },
  admin: {
    group: ADMIN.groups.club,
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'number', 'tag', 'active', 'order'],
    description: 'Karty v sekcii 03 „Zápasníci klubu“. Bez váhy a bilancie.',
  },
  defaultSort: 'order',
  access: contentAccess,
  hooks: {
    beforeChange: [setFullName],
    afterChange: [revalidateSiteAfterChange],
    afterDelete: [revalidateSiteAfterDelete],
  },
  fields: [
    { name: 'fullName', type: 'text', admin: { hidden: true } },
    {
      type: 'row',
      fields: [
        { name: 'firstName', label: 'Meno', type: 'text', required: true },
        { name: 'lastName', label: 'Priezvisko', type: 'text', required: true },
      ],
    },
    imageRef({ name: 'photo', label: 'Portrét', required: true }),
    {
      type: 'row',
      fields: [
        {
          name: 'number',
          label: 'Číslo',
          type: 'number',
          min: 0,
          admin: { description: 'Zobrazí sa ako „No. 01“.' },
        },
        {
          name: 'tag',
          label: 'Štítok',
          type: 'text',
          admin: { description: 'Napr. „Aj tréner“. Prázdne = bez štítku.' },
        },
      ],
    },
    {
      name: 'achievements',
      label: 'Úspechy',
      type: 'array',
      labels: { singular: 'Úspech', plural: 'Úspechy' },
      fields: [{ name: 'text', label: 'Text', type: 'text', required: true }],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'active',
          label: 'Zobraziť na webe',
          type: 'checkbox',
          defaultValue: true,
          admin: { components: { Cell: toggleCell({ editable: true }) } },
        },
        {
          name: 'order',
          label: 'Poradie',
          type: 'number',
          defaultValue: 0,
          admin: { components: kitField.stepper() },
        },
      ],
    },
  ],
}
