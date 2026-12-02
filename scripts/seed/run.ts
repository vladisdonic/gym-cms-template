import path from 'path'
import type { CollectionSlug, GlobalSlug, Payload, Where } from 'payload'

import {
  fighterData,
  globalData,
  MEDIA,
  pageData,
  postData,
  type Refs,
  slotData,
  timelineData,
  trainerData,
  TRAININGS,
} from './content'

/** Časť Local API, ktorú seed používa (v teste ju nahrádza fake v pamäti). */
export type SeedPayload = Pick<
  Payload,
  'find' | 'create' | 'update' | 'findGlobal' | 'updateGlobal'
>

export type SeedOptions = {
  /** Adresár so súbormi médií (scripts/seed/assets). */
  assetsDir: string
  /** Prepíše existujúce dokumenty a globals obsahom zo seedu. Bez neho sa existujúce nemenia. */
  force?: boolean
  log?: (message: string) => void
}

export type SeedCounts = { created: number; updated: number; skipped: number }
export type SeedReport = Record<string, SeedCounts>

/**
 * Nový objekt pre každú operáciu: Payload a storage adapter si do `req.context` zapisujú stav
 * (`skipCloudStorage` po prvom nahratí do R2), takže zdieľaný objekt by ďalšie súbory do R2
 * potichu preskočil.
 */
const ctx = () => ({ disableRevalidate: true })

type AnyDoc = { id: number } & Record<string, unknown>
type Api = {
  find: (args: Record<string, unknown>) => Promise<{ docs: AnyDoc[] }>
  create: (args: Record<string, unknown>) => Promise<AnyDoc>
  update: (args: Record<string, unknown>) => Promise<AnyDoc>
  findGlobal: (args: Record<string, unknown>) => Promise<Record<string, unknown>>
  updateGlobal: (args: Record<string, unknown>) => Promise<Record<string, unknown>>
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Payload pri kolízii názvu súboru pridá „-1“, „-2“… → hľadáme `nazov(-N)?.ext`. */
export const matchesSeedFilename = (file: string, candidate: string): boolean => {
  const ext = path.extname(file)
  const base = file.slice(0, -ext.length)
  return new RegExp(`^${escapeRe(base)}(-\\d+)?${escapeRe(ext)}$`).test(candidate)
}

export async function seed(payload: SeedPayload, options: SeedOptions): Promise<SeedReport> {
  const api = payload as unknown as Api
  const { force = false, log = () => {} } = options
  const report: SeedReport = {}
  const count = (key: string, kind: keyof SeedCounts) => {
    report[key] ??= { created: 0, updated: 0, skipped: 0 }
    report[key][kind] += 1
  }

  const upsert = async (
    collection: CollectionSlug,
    where: Where,
    data: Record<string, unknown>,
  ): Promise<number> => {
    const { docs } = await api.find({ collection, where, limit: 1, depth: 0, context: ctx() })
    const existing = docs[0]
    if (existing) {
      if (force) {
        await api.update({ collection, id: existing.id, data, depth: 0, context: ctx() })
        count(collection, 'updated')
      } else {
        count(collection, 'skipped')
      }
      return existing.id
    }
    const created = await api.create({ collection, data, depth: 0, context: ctx() })
    count(collection, 'created')
    return created.id
  }

  const ids = {
    media: new Map<string, number>(),
    training: new Map<string, number>(),
    fighter: new Map<string, number>(),
  }
  const lookup = (map: Map<string, number>, kind: string) => (key: string) => {
    const id = map.get(key)
    if (id === undefined) throw new Error(`seed: chýba ${kind} „${key}“`)
    return id
  }
  const refs: Refs = {
    media: lookup(ids.media, 'médium'),
    training: lookup(ids.training, 'tréning'),
    fighter: lookup(ids.fighter, 'zápasník'),
  }

  // 1) Médiá — podľa názvu súboru, súbor sa pri --force nenahráva znova (len alt).
  for (const { file, alt } of MEDIA) {
    const base = file.slice(0, -path.extname(file).length)
    const { docs } = await api.find({
      collection: 'media',
      where: { filename: { like: base } },
      limit: 50,
      depth: 0,
      context: ctx(),
    })
    const existing = docs.find((d) => matchesSeedFilename(file, String(d.filename ?? '')))
    const data = { alt, archiveTone: false }
    if (existing) {
      if (force) {
        await api.update({ collection: 'media', id: existing.id, data, depth: 0, context: ctx() })
        count('media', 'updated')
      } else {
        count('media', 'skipped')
      }
      ids.media.set(file, existing.id)
      continue
    }
    const created = await api.create({
      collection: 'media',
      data,
      filePath: path.join(options.assetsDir, file),
      depth: 0,
      context: ctx(),
    })
    count('media', 'created')
    ids.media.set(file, created.id)
  }
  log(`médiá: ${ids.media.size}`)

  // 2) Tréningy, zápasníci, tréneri, rozvrh, časová os, články.
  for (const t of TRAININGS) {
    ids.training.set(t.name, await upsert('trainings', { slug: { equals: t.slug } }, t))
  }
  for (const f of fighterData(refs)) {
    const id = await upsert(
      'fighters',
      { and: [{ firstName: { equals: f.firstName } }, { lastName: { equals: f.lastName } }] },
      f,
    )
    ids.fighter.set(`${f.firstName} ${f.lastName}`, id)
  }
  for (const t of trainerData(refs)) {
    await upsert('trainers', { name: { equals: t.name } }, t)
  }
  for (const s of slotData(refs)) {
    await upsert(
      'schedule-slots',
      {
        and: [
          { weekday: { equals: s.weekday } },
          { time: { equals: s.time } },
          { training: { equals: s.training } },
        ],
      },
      s,
    )
  }
  for (const e of timelineData(refs)) {
    await upsert(
      'timeline-entries',
      { and: [{ label: { equals: e.label } }, { title: { equals: e.title } }] },
      e,
    )
  }
  for (const p of postData(refs)) {
    await upsert('posts', { slug: { equals: p.slug } }, p)
  }
  for (const p of pageData(refs)) {
    await upsert('pages', { slug: { equals: p.slug } }, p)
  }

  // 3) Globals — existujúci (už uložený) global sa bez --force nemení.
  for (const [slug, data] of Object.entries(globalData(refs)) as [GlobalSlug, object][]) {
    const existing = await api.findGlobal({ slug, depth: 0, context: ctx() })
    if (existing?.updatedAt && !force) {
      count(`global:${slug}`, 'skipped')
      continue
    }
    await api.updateGlobal({ slug, data, depth: 0, context: ctx() })
    count(`global:${slug}`, existing?.updatedAt ? 'updated' : 'created')
  }

  return report
}
