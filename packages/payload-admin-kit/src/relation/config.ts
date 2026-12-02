import type { RelationshipField } from 'payload'

import { defaultRelationHoverLabels } from './labels'
import type { RelationHoverKitProps, RelationHoverOptions } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Hover karta na vzťahu: nad vybranou hodnotou poľa (napr. tréner v termíne)
 * sa ukáže fotka, meno, podnadpis a počet použití. Mení len `admin.components.Field`
 * (pôvodné pole Payloadu ostáva vnútri); hasMany a polymorfné vzťahy necháva bez zmeny.
 *
 *   kitRelation.hover({ name: 'trainer', type: 'relationship', relationTo: 'trainers' },
 *     { image: 'photo.image', subtitle: 'role' })
 */
export const kitRelation = {
  hover: <T extends RelationshipField>(field: T, options: RelationHoverOptions = {}): T => {
    if (field.hasMany || Array.isArray(field.relationTo)) return field
    const components = field.admin?.components ?? {}
    if (components.Field) return field
    const kit: RelationHoverKitProps = {
      ...(options.image ? { image: options.image } : {}),
      ...(options.subtitle ? { subtitle: options.subtitle } : {}),
      labels: { ...defaultRelationHoverLabels, ...options.labels },
    }
    return {
      ...field,
      admin: {
        ...field.admin,
        components: {
          ...components,
          Field: { path: `${RSC}#RelationHover`, clientProps: { kit } },
        },
      },
    }
  },
}
