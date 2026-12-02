import type { CollectionConfig } from 'payload'

import { adminOnly, adminOnlyField, adminOrSelf, isAdmin } from '@/access'
import { ADMIN } from '@/lib/copy'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Používateľ', plural: 'Používatelia' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role'],
    group: ADMIN.groups.settings,
    // editor nevidí správu používateľov (účet si upraví cez „Účet“)
    hidden: ({ user }) => !isAdmin(user),
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    admin: ({ req }) => Boolean(req.user),
    read: adminOrSelf,
    create: adminOnly,
    update: adminOrSelf,
    delete: adminOnly,
  },
  hooks: {
    beforeChange: [
      // Prvý vytvorený účet (create-first-user) je vždy admin.
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const { totalDocs } = await req.payload.count({ collection: 'users', req })
        if (totalDocs === 0) return { ...data, role: 'admin' }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', label: 'Meno' },
    {
      name: 'role',
      type: 'select',
      label: 'Rola',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      admin: { description: 'Prvý vytvorený účet je vždy Administrátor.' },
      options: [
        { label: 'Administrátor', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
      access: { create: adminOnlyField, update: adminOnlyField },
    },
  ],
}
