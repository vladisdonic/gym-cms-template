import type { CustomComponent } from 'payload'

import { defaultPositionLabels } from './labels'
import type { PositionKitProps, PositionPickerOptions } from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Výrez fotky klikom pod textovým poľom `object-position`:
 *
 *   { name: 'position', type: 'text', admin: { components: { afterInput: [kitPosition.picker()] } } }
 *
 * Fotka je zo súrodeneckého uploadu (`image`). Pole a jeho validácia ostávajú; schéma sa nemení.
 */
export const kitPosition = {
  picker: (options: PositionPickerOptions = {}): CustomComponent => {
    const kit: PositionKitProps = {
      image: options.image ?? 'image',
      relationTo: options.relationTo ?? 'media',
      labels: { ...defaultPositionLabels, ...options.labels },
    }
    return { path: `${RSC}#PositionAfterInput`, clientProps: { kit } }
  },
}
