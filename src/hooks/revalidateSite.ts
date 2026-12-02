import { revalidatePath } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
  PayloadRequest,
  RequestContext,
} from 'payload'

/**
 * Web je SSG s ~15 stránkami, granulárna revalidácia sa neoplatí:
 * každé uloženie v CMS pregeneruje celý web. Seed a migrácie posielajú
 * `context: { disableRevalidate: true }`.
 */
export const revalidateSite = (logger?: Pick<PayloadRequest['payload']['logger'], 'warn'>) => {
  try {
    revalidatePath('/', 'layout')
  } catch (err) {
    // Mimo Next servera (payload run, CLI) revalidatePath nie je k dispozícii.
    logger?.warn({ err }, 'revalidateSite: revalidatePath zlyhal')
  }
}

const revalidate = (req: PayloadRequest, context: RequestContext) => {
  if (context.disableRevalidate) return
  revalidateSite(req.payload.logger)
}

export const revalidateSiteAfterChange: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req,
  context,
}) => {
  // Uloženie konceptu, ktorý ešte nebol publikovaný, web nemení.
  const isDraft = doc?._status === 'draft'
  const wasPublished = previousDoc?._status === 'published'
  if (!isDraft || wasPublished) revalidate(req, context)
  return doc
}

/**
 * afterChange na `media`: nové médium web ešte nepoužíva (odkaz naň pribudne až uložením
 * článku či stránky, ktoré web revaliduje). Hromadné nahratie 20 fotiek tak nepregeneruje
 * web 20-krát. Úprava (alt text, výmena súboru) web mení.
 */
export const revalidateMediaAfterChange: CollectionAfterChangeHook = ({
  doc,
  operation,
  req,
  context,
}) => {
  if (operation !== 'create') revalidate(req, context)
  return doc
}

export const revalidateSiteAfterDelete: CollectionAfterDeleteHook = ({ doc, req, context }) => {
  revalidate(req, context)
  return doc
}

export const revalidateGlobalAfterChange: GlobalAfterChangeHook = ({ doc, req, context }) => {
  revalidate(req, context)
  return doc
}

declare module 'payload' {
  export interface RequestContext {
    /** Preskočí `revalidateSite` (seed, migrácie, interné prepočty). */
    disableRevalidate?: boolean
  }
}
