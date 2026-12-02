import { kitPosition } from '@gym-cms/admin-kit'
import type { GroupField } from 'payload'

type ImageRefOptions = {
  name: string
  label: string
  required?: boolean
  description?: string
}

/**
 * Fotka v kontexte: tá istá fotka z Médií má na rôznych miestach iný alt,
 * popisku aj výrez (`object-position`). Prázdny alt = alt z Médií.
 */
export const imageRef = ({
  name,
  label,
  required = false,
  description,
}: ImageRefOptions): GroupField => ({
  name,
  label,
  type: 'group',
  admin: { description },
  fields: [
    {
      name: 'image',
      label: 'Fotka',
      type: 'upload',
      relationTo: 'media',
      required,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'alt',
          label: 'Alternatívny text',
          type: 'text',
          admin: { description: 'Prázdne = alt z Médií.', width: '50%' },
        },
        {
          name: 'caption',
          label: 'Popiska',
          type: 'text',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'position',
      label: 'Výrez (object-position)',
      type: 'text',
      admin: {
        description: 'Napr. „50% 28%“ (vodorovne, zvisle). Prázdne = stred.',
        // Klik alebo ťahanie po fotke pod poľom.
        components: { afterInput: [kitPosition.picker()] },
      },
      validate: (value: unknown) =>
        !value ||
        (typeof value === 'string' && /^\d{1,3}% \d{1,3}%$/.test(value.trim())) ||
        'Zadaj dve percentá, napr. „50% 28%“.',
    },
  ],
})
