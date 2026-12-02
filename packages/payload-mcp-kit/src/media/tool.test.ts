import type { CollectionConfig } from 'payload'
import { describe, expect, it } from 'vitest'

import { uploadExtraFields } from './tool'

describe('uploadExtraFields', () => {
  it('ponúkne len polia, ktoré editor vidí a mení; bez interných polí úložiska', () => {
    const media = {
      slug: 'media',
      upload: true,
      fields: [
        { name: 'alt', type: 'text', required: true },
        { name: 'caption', type: 'text', label: 'Popiska' },
        { name: 'archiveTone', type: 'checkbox', label: 'Archívny tón' },
        // ako @payloadcms/plugin-cloud-storage (getFields.js)
        { name: 'prefix', type: 'text', admin: { hidden: true, readOnly: true } },
        { name: '_objectKey', type: 'text', admin: { hidden: true, readOnly: true } },
        { name: 'credit', type: 'text', admin: { readOnly: true } },
        { name: 'secret', type: 'text', hidden: true },
        { name: 'sizes', type: 'group', fields: [] },
      ],
    } as unknown as CollectionConfig

    expect(uploadExtraFields(media).map((f) => f.name)).toEqual(['caption', 'archiveTone'])
  })
})
