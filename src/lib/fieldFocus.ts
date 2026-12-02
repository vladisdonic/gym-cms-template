/**
 * Atribúty `data-field` na textoch z CMS (A5, klik v živom náhľade otvorí pole v admine).
 * Len v draftMode (náhľad z adminu); na verejnom webe sa nevykreslia.
 *
 * Použitie v server komponente:
 *   const f = await globalFields('home')
 *   <h1 {...f('hero.title')}>…</h1>
 * Cesta je cesta poľa vo formulári Payloadu (pomenované záložky a skupiny áno, riadky nie,
 * položky polí `array` s indexom: `story.facts.0.value`).
 */
import { type FieldAttrs, type FieldDoc, fieldAttrs } from '@gym-cms/admin-kit/preview'
import { draftMode } from 'next/headers'
import { cache } from 'react'

export type { FieldAttrs }

/** Atribúty pre cestu poľa; mimo draftMode `undefined` (spread `{...f('x')}` nič nepridá). */
export type FieldFn = (path: string) => FieldAttrs | undefined

/** Bez atribútov (komponent mimo náhľadu, napr. štýlová príručka). */
export const noFields: FieldFn = () => undefined

const isDraft = cache(async () => (await draftMode()).isEnabled)

const forDoc = async (doc: FieldDoc): Promise<FieldFn> =>
  (await isDraft()) ? (path) => fieldAttrs(doc, path) : noFields

/** Texty globalu (stránky alebo sekcie), napr. `globalFields('home')`. */
export const globalFields = (slug: string) => forDoc({ global: slug })

/** Texty záznamu kolekcie, napr. `docFields('posts', post.id)`. */
export const docFields = (collection: string, id: string | number) => forDoc({ collection, id })

/** Polia skupiny/záložky: `within(f, 'hero')('title')` = `f('hero.title')`. */
export const within =
  (f: FieldFn, prefix: string): FieldFn =>
  (path) =>
    f(`${prefix}.${path}`)
