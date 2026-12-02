import type { CollectionSlug, RelationshipField } from 'payload'

import { defaultEditLabels } from '../edit/labels'
import { UPDATED_BY, nextAuthor } from './model'

const RSC = '@gym-cms/admin-kit/rsc'

/** Pomocníci pre úpravu záznamu v kolekciách projektu. */
export const kitEdit = {
  /**
   * Autor poslednej úpravy: vzťah na používateľov, skrytý a len na čítanie. Hodnotu
   * nastaví hook z prihláseného používateľa; z požiadavky sa ignoruje, preto ho nepodvrhne
   * klient ani MCP (skryté pole nevidí ani `describe_fields`). Úprava cez MCP kľúč sa pripíše
   * vlastníkovi kľúča (plugin MCP dá do `req.user` jeho používateľa). Panel dokumentu ukáže riadok
   * „Upravil“, verzie autora. Kit pole nepridá sám — projekt ho dá do kolekcií s verziami.
   */
  updatedByField: ({
    relationTo = 'users',
    label = defaultEditLabels.updatedBy,
  }: { relationTo?: string; label?: string } = {}): RelationshipField => ({
    name: UPDATED_BY,
    type: 'relationship',
    relationTo: relationTo as CollectionSlug,
    label,
    // Vždy len id: odpoveď API ani web nedostanú dokument používateľa; anonym id nevidí.
    maxDepth: 0,
    access: { read: ({ req }) => Boolean(req.user), create: () => false, update: () => false },
    admin: {
      readOnly: true,
      hidden: true,
      disableListColumn: true,
      // Porovnanie verzií pole neukáže (inak e-mail autora aj editorovi); autor je v zozname Verzie.
      components: { Diff: `${RSC}#NoDiff` },
    },
    hooks: {
      beforeChange: [
        ({ req, originalDoc }) =>
          nextAuthor({
            user: req.user,
            previous: (originalDoc as Record<string, unknown> | undefined)?.[UPDATED_BY],
            relationTo,
          }),
      ],
    },
  }),
}
