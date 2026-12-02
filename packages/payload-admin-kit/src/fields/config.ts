import type {
  Block,
  CustomComponent,
  FieldClientComponent,
  FieldServerComponent,
  PayloadComponent,
} from 'payload'

import { fieldsLabels } from './labels'
import { decorateBlocks } from './plugin'
import type { AdminKitFieldsLabels, CharCounterProps, StepButtonProps } from './types'

export type * from './types'

const RSC = '@gym-cms/admin-kit/rsc'

/** Typ `admin.components.Field` v Payloade. */
type FieldComponent = PayloadComponent<FieldClientComponent | FieldServerComponent>

const component = (exportName: string, props: object): CustomComponent => ({
  path: `${RSC}#${exportName}`,
  clientProps: props,
})

/**
 * Pomocníci sady polí — tam, kde CSS z `styles/fields.css` nestačí.
 * Vracajú `admin.components` Payloadu, nastavenia idú cez `clientProps` (serializovateľné).
 *
 *   { name: 'title', type: 'text', admin: { components: { afterInput: [kitField.counter({ max: 60 })] } } }
 *   { name: 'order', type: 'number', admin: { components: kitField.stepper() } }
 *   { name: 'amount', type: 'number', admin: { components: { afterInput: [kitField.unit('€')] } } }
 *   slug: { admin: { components: { Field: kitField.prefix({ path: 'blog/', field: Field }) } } }
 */
export const kitField = {
  /** Počítadlo znakov „42 / 60“ v riadku labelu (text, textarea), `afterInput`. */
  counter: (props: CharCounterProps): CustomComponent => component('CharCounter', props),

  /**
   * Prefix URL `{{domain}}/` pred textovým poľom alebo slugom (`admin.components.Field`).
   * Doménu berie z `brand.domain` kitu. `field` = pôvodný Field komponent (napr. `SlugField`
   * zo `slugField()` Payloadu) — jeho `clientProps` (`useAsSlug`) sa zachovajú.
   */
  prefix: ({
    path,
    text,
    field,
  }: { path?: string; text?: string; field?: FieldComponent } = {}): FieldComponent => {
    const base =
      field && typeof field === 'object' && 'clientProps' in field && field.clientProps
        ? (field.clientProps as object)
        : {}
    return {
      path: `${RSC}#PrefixField`,
      clientProps: {
        ...base,
        ...(path ? { prefixPath: path } : {}),
        ...(text ? { prefixText: text } : {}),
      },
    }
  },

  /** Stepper −/+ okolo čísla (`beforeInput` + `afterInput`), rešpektuje `min`/`max` poľa. */
  stepper: ({ step, labels }: Pick<StepButtonProps, 'step' | 'labels'> = {}): {
    beforeInput: CustomComponent[]
    afterInput: CustomComponent[]
  } => {
    const props = (direction: -1 | 1): StepButtonProps => ({
      direction,
      ...(step !== undefined ? { step } : {}),
      ...(labels ? { labels } : {}),
    })
    return {
      beforeInput: [component('StepButton', props(-1))],
      afterInput: [component('StepButton', props(1))],
    }
  },

  /** Jednotka v poli vpravo (€, min), `afterInput`. */
  unit: (unit: string): CustomComponent => component('FieldUnit', { unit }),

  /**
   * Číslované riadky polí array v blokoch Lexicalu (`BlocksFeature({ blocks: kitField.blocks(…) })`).
   * Plugin ich nevidí — editor Lexicalu je funkcia, nie zoznam polí. Mení len `admin.components`
   * (schéma ostáva).
   */
  blocks: <T extends Block>(blocks: T[], labels?: Partial<AdminKitFieldsLabels>): T[] =>
    decorateBlocks(blocks, fieldsLabels(labels)),
}
