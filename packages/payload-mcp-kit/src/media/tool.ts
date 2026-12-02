import type { CollectionConfig, Config } from 'payload'
import { z } from 'zod'

import { type Entities, labelText } from '../entities'
import { errorMessage, failure, type McpTool, reply } from '../tools'
import { FetchError, fetchSafe } from './fetchSafe'

type ExtraField = { name: string; type: 'text' | 'textarea' | 'checkbox'; label: string }

/**
 * Voliteľné polia nahrávania: text a checkbox na najvyššej úrovni, okrem `alt`. Len polia, ktoré
 * editor vidí a môže meniť: interné polia úložiska (`prefix`, `_objectKey` z cloud-storage sú
 * `admin.hidden` a `readOnly`, cez API však zapisovateľné) by inak AI mohla nastaviť a zmeniť
 * cestu súboru v úložisku.
 */
export const uploadExtraFields = (collection: CollectionConfig): ExtraField[] =>
  collection.fields.flatMap((field): ExtraField[] => {
    if (!('name' in field) || field.name === 'alt' || field.name.startsWith('_')) return []
    if (field.type !== 'text' && field.type !== 'textarea' && field.type !== 'checkbox') return []
    if (field.hidden || field.admin?.hidden || field.admin?.readOnly || field.admin?.disabled) {
      return []
    }
    const description = labelText(field.admin?.description)
    const label = [labelText(field.label) || field.name, description].filter(Boolean).join(' — ')
    return [{ name: field.name, type: field.type, label }]
  })

const mimeTypesOf = (collection: CollectionConfig): string[] =>
  typeof collection.upload === 'object' && collection.upload.mimeTypes
    ? collection.upload.mimeTypes
    : []

export const mediaTools = (config: Config, entities: Entities, allowHosts: string[]): McpTool[] => {
  const uploads = entities.collections.filter((c) => c.kind === 'upload').map((c) => c.slug)
  if (uploads.length === 0) return []
  const configs = new Map(
    (config.collections ?? []).filter((c) => uploads.includes(c.slug)).map((c) => [c.slug, c]),
  )
  const primary = configs.get(uploads[0]) as CollectionConfig
  const extras = uploadExtraFields(primary)

  return [
    {
      name: 'upload_media_from_url',
      description: `Stiahne obrázok z verejnej https adresy a uloží ho do knižnice médií webu. Vráti ID média — to potom priraď do poľa s obrázkom (napr. pri článku). Max 15 MB, povolené typy: ${
        mimeTypesOf(primary)
          .filter((m) => m !== 'image/svg+xml')
          .join(', ') || 'obrázky a videá'
      } (SVG nie).`,
      parameters: {
        url: z.string().describe('Verejná https adresa súboru.'),
        alt: z.string().min(1).describe('Alternatívny text (čo je na obrázku), po slovensky.'),
        ...(uploads.length > 1
          ? {
              collection: z
                .enum(uploads as [string, ...string[]])
                .optional()
                .describe(`Kolekcia médií (predvolene ${uploads[0]}).`),
            }
          : {}),
        ...Object.fromEntries(
          extras.map((f) => [
            f.name,
            (f.type === 'checkbox' ? z.boolean() : z.string()).optional().describe(f.label),
          ]),
        ),
      },
      handler: async (args, req) => {
        const { url, alt, collection, ...rest } = args as {
          url: string
          alt: string
          collection?: string
        } & Record<string, unknown>
        const slug = collection ?? uploads[0]
        const target = configs.get(slug)
        if (!target) return failure(`kolekcia médií „${slug}“ neexistuje.`)

        const allowed = new Set(uploadExtraFields(target).map((f) => f.name))
        const data: Record<string, unknown> = { alt }
        for (const [key, value] of Object.entries(rest)) if (allowed.has(key)) data[key] = value

        try {
          const file = await fetchSafe(url, { allowHosts, mimeTypes: mimeTypesOf(target) })
          const doc = (await req.payload.create({
            collection: slug as never,
            data: data as never,
            file: {
              data: file.data,
              mimetype: file.mimetype,
              name: file.filename,
              size: file.data.length,
            },
            depth: 0,
            overrideAccess: false,
            req,
          })) as unknown as Record<string, unknown>

          const { id, filename, url: fileUrl, width, height } = doc
          return reply(JSON.stringify({ id, filename, url: fileUrl, width, height }, null, 2))
        } catch (error) {
          return failure(error instanceof FetchError ? error.message : errorMessage(error))
        }
      },
    },
  ]
}
