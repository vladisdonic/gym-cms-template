/**
 * Endpointy kolekcie `schedule-slots` pre týždenný pohľad v admine:
 * `POST /api/schedule-slots/new-schedule` a `POST /api/schedule-slots/cancel-schedule`,
 * telo `{ "start": "YYYY-MM-DD" }`.
 *
 * Plán sa vždy prepočíta na serveri (klientovi sa neverí), zápisy idú s oprávneniami
 * prihláseného v jednej transakcii a web sa revaliduje raz, až po commite.
 */
import { type PostgresAdapter, sql } from '@payloadcms/db-postgres'
import {
  addDataAndFileToRequest,
  commitTransaction,
  type Endpoint,
  initTransaction,
  killTransaction,
  type PayloadRequest,
} from 'payload'

import { revalidateSite } from '@/hooks/revalidateSite'
import { ADMIN } from '@/lib/copy'
import { isDay, relId, zonedDay } from '@/lib/schedule'
import {
  dayToISO,
  type PlanError,
  type PlanSlot,
  planCancel,
  planNewSchedule,
} from '@/lib/schedulePlan'
import type { ScheduleSlot } from '@/payload-types'

const COLLECTION = 'schedule-slots'
const ERR = ADMIN.schedule.errors

type RawSlot = PlanSlot & { doc: ScheduleSlot }

/**
 * Všetky termíny (surové, depth 0 → id tréningu aj trénera) s oprávneniami prihláseného.
 * Termín bez tréningu (zmazaný tréning) plán vynechá, ako ho vynechá aj týždeň v admine.
 */
const loadSlots = async (req: PayloadRequest): Promise<RawSlot[]> => {
  const { docs } = await req.payload.find({
    collection: COLLECTION,
    depth: 0,
    pagination: false,
    overrideAccess: false,
    user: req.user,
    req,
  })
  return docs.flatMap((doc) => {
    const training = relId(doc.training)
    if (training === undefined) return []
    return [
      {
        id: doc.id,
        weekday: Number(doc.weekday) as PlanSlot['weekday'],
        time: doc.time,
        training: { id: training },
        validFrom: zonedDay(doc.validFrom),
        validTo: doc.validTo ? zonedDay(doc.validTo) : null,
        doc,
      },
    ]
  })
}

/**
 * Zámok na celú akciu (do konca transakcie): dva súbežné požiadavky by inak oba prešli
 * kontrolou „pripravovaný rozvrh už existuje“ a skopírovali rozvrh dvakrát. Druhý počká na
 * commit prvého a potom už vidí jeho termíny.
 */
const lockSchedule = async (req: PayloadRequest) => {
  const id = await req.transactionID
  const tx = id
    ? (req.payload.db as unknown as PostgresAdapter).sessions[String(id)]?.db
    : undefined
  if (!tx) throw new Error('schedule: transakcia nie je k dispozícii, zámok sa nedá vziať')
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('schedule-slots:plan'))`)
}

const error = (message: string, status: number) => Response.json({ error: message }, { status })

/**
 * Spoločný priebeh: prihlásenie, deň z tela, plán, transakcia, revalidácia. `run` vráti kód
 * chyby plánu (nič nezapísal) alebo výsledok na odpoveď.
 */
const action =
  (
    run: (
      req: PayloadRequest,
      slots: RawSlot[],
      start: string,
      today: string,
    ) => Promise<PlanError | Record<string, unknown>>,
  ) =>
  async (req: PayloadRequest): Promise<Response> => {
    if (!req.user) return error(ERR.unauthorized, 401)
    await addDataAndFileToRequest(req)
    const start = (req.data as { start?: unknown } | undefined)?.start
    if (!isDay(start)) return error(ERR.date, 400)

    const shouldCommit = await initTransaction(req)
    let result: PlanError | Record<string, unknown>
    try {
      if (shouldCommit) await lockSchedule(req)
      result = await run(req, await loadSlots(req), start, zonedDay(new Date()))
      if (shouldCommit) {
        await (typeof result === 'string' ? killTransaction(req) : commitTransaction(req))
      }
    } catch (err) {
      if (shouldCommit) await killTransaction(req)
      req.payload.logger.error({ err }, 'schedule: akcia rozvrhu zlyhala, transakcia vrátená')
      const status = (err as { status?: number }).status
      return status === 403 ? error(ERR.unauthorized, 403) : error(ERR.failed, 500)
    }
    if (typeof result === 'string') {
      return error(ERR[result], result === 'not-future' || result === 'nothing' ? 400 : 409)
    }
    revalidateSite(req.payload.logger)
    return Response.json(result)
  }

/** Zápisy bez revalidácie po každom dokumente (revaliduje sa raz po commite) a bez načítania vzťahov. */
const writeOptions = (req: PayloadRequest) =>
  ({
    depth: 0,
    overrideAccess: false,
    user: req.user,
    req,
    context: { disableRevalidate: true },
  }) as const

export const newScheduleEndpoint: Endpoint = {
  path: '/new-schedule',
  method: 'post',
  handler: action(async (req, slots, start, today) => {
    const result = planNewSchedule(slots, start, today)
    if (!result.ok) return result.error
    const { end, source } = result.plan
    for (const { doc, training } of source) {
      await req.payload.create({
        collection: COLLECTION,
        data: {
          weekday: doc.weekday,
          time: doc.time,
          training: training.id,
          trainer: relId(doc.trainer) ?? null,
          validFrom: dayToISO(start),
          validTo: doc.validTo ?? null,
          excludeFromFirstTraining: doc.excludeFromFirstTraining ?? false,
          note: doc.note ?? null,
        },
        ...writeOptions(req),
      })
      await req.payload.update({
        collection: COLLECTION,
        id: doc.id,
        data: { validTo: dayToISO(end) },
        ...writeOptions(req),
      })
    }
    return { start, end, copied: source.length }
  }),
}

export const cancelScheduleEndpoint: Endpoint = {
  path: '/cancel-schedule',
  method: 'post',
  handler: action(async (req, slots, start, today) => {
    const result = planCancel(slots, start, today)
    if (!result.ok) return result.error
    const { end, remove, reopen } = result.plan
    // Hromadné mazanie chyby nehádže (vracia ich, bez práv dokument vynechá) → vyhoď, nech sa
    // transakcia vráti.
    const { docs, errors } = await req.payload.delete({
      collection: COLLECTION,
      where: { id: { in: remove.map((s) => s.id) } },
      ...writeOptions(req),
    })
    if (errors.length > 0 || docs.length !== remove.length) {
      throw new Error(
        `zmazané ${docs.length} z ${remove.length}: ${errors.map((e) => e.message).join('; ')}`,
      )
    }
    for (const { slot, validTo } of reopen) {
      await req.payload.update({
        collection: COLLECTION,
        id: slot.id,
        data: { validTo: validTo ? dayToISO(validTo) : null },
        ...writeOptions(req),
      })
    }
    return { start, end, removed: remove.length, reopened: reopen.length }
  }),
}
