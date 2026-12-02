import React from 'react'

import { Img } from '@/components/ui/Img'
import { Lnk } from '@/components/ui/Lnk'
import { Thai } from '@/components/ui/Thai'
import { type FieldFn, within } from '@/lib/fieldFocus'
import { weeklyTrainingsLabel } from '@/lib/home'
import { resolveHref } from '@/lib/links'
import type { Slot } from '@/lib/schedule'
import type { Home, Site, Trainer } from '@/payload-types'

type Chapter = NonNullable<Home['chapters']>[number]

type Ctx = {
  site: Pick<Site, 'links' | 'social'>
  trainers: Pick<Trainer, 'id' | 'name' | 'role'>[]
  weekly: string | null
  /** `data-field` globalu `home` v náhľade (A5). */
  field?: FieldFn
}

function ChapterTop({ chapter, field }: { chapter: Chapter; field?: FieldFn }) {
  return (
    <div className="chap-top">
      <p className="m" {...field?.('kicker')}>
        {chapter.kicker}
      </p>
      {chapter.sideLabel && (
        <p className="m" {...field?.('sideLabel')}>
          {chapter.sideLabel}
        </p>
      )}
    </div>
  )
}

function ChapterHead({
  chapter,
  titleId,
  field,
}: {
  chapter: Chapter
  titleId: string
  field?: FieldFn
}) {
  return (
    <>
      <div className="chap-num">
        <p className="d chap-no" {...field?.('number')}>
          {chapter.number}
        </p>
        <Thai numeral>{chapter.thaiNumeral}</Thai>
      </div>
      <h2 className="d chap-title" id={titleId} {...field?.('title')}>
        {chapter.title}
      </h2>
      <p className="chap-text" {...field?.('text')}>
        {chapter.text}
      </p>
    </>
  )
}

/** Odkazy (bez URL sa nezobrazia) a počet tréningov týždenne. */
function ChapterLinks({ chapter, ctx }: { chapter: Chapter; ctx: Ctx }) {
  const links = (chapter.links ?? [])
    .map((link) => ({ ...link, url: resolveHref(link, ctx.site) }))
    .filter((link): link is typeof link & { url: string } => Boolean(link.url))
  const weekly = chapter.showWeeklyCount ? ctx.weekly : null
  if (!links.length && !weekly) return null
  return (
    <div className="chap-links">
      {links.map((link) => (
        <Lnk key={link.id ?? link.label} href={link.url} mono>
          {link.label}
        </Lnk>
      ))}
      {weekly && <span className="m">{weekly}</span>}
    </div>
  )
}

function TrainerList({ trainers }: { trainers: Ctx['trainers'] }) {
  if (!trainers.length) return null
  return (
    <ul className="chap-trainers">
      {trainers.map((t) => (
        <li key={t.id}>
          <span className="chap-trainer">{t.name}</span>
          <span className="m">{t.role}</span>
        </li>
      ))}
    </ul>
  )
}

const chapterField = (ctx: Ctx, index: number) =>
  ctx.field ? within(ctx.field, `chapters.${index}`) : undefined

/** Kapitola s fotkou na pozadí (01 Tréning, 03 Komunita). */
function ChapterBg({ chapter, index, ctx }: { chapter: Chapter; index: number; ctx: Ctx }) {
  const titleId = `ch${index + 1}`
  const field = chapterField(ctx, index)
  return (
    <section id={chapter.anchor || undefined} className="chap" aria-labelledby={titleId}>
      <Img image={chapter.image} className="chap-bg" anim="develop" />
      <div className="chap-shade" />
      <div className="chap-in">
        <ChapterTop chapter={chapter} field={field} />
        <div className="chap-body">
          <ChapterHead chapter={chapter} titleId={titleId} field={field} />
          {chapter.showTrainers && <TrainerList trainers={ctx.trainers} />}
          <ChapterLinks chapter={chapter} ctx={ctx} />
        </div>
      </div>
    </section>
  )
}

/** Kapitola text + fotka vedľa seba (02 Tréneri) so zoznamom trénerov z kolekcie. */
function ChapterSplit({ chapter, index, ctx }: { chapter: Chapter; index: number; ctx: Ctx }) {
  const titleId = `ch${index + 1}`
  const field = chapterField(ctx, index)
  return (
    <section id={chapter.anchor || undefined} className="chap" aria-labelledby={titleId}>
      <div className="chap-split">
        <div className="txt">
          <ChapterTop chapter={chapter} field={field} />
          <div className="chap-body">
            <ChapterHead chapter={chapter} titleId={titleId} field={field} />
            {chapter.showTrainers && <TrainerList trainers={ctx.trainers} />}
            <ChapterLinks chapter={chapter} ctx={ctx} />
          </div>
        </div>
        <div className="pic">
          <Img image={chapter.image} anim="develop" sizes="(max-width: 760px) 100vw, 58vw" />
        </div>
      </div>
    </section>
  )
}

type Props = {
  chapters: Home['chapters']
  trainers: Ctx['trainers']
  slots: readonly Slot[]
  site: Ctx['site']
  /** `data-field` globalu `home` v náhľade (A5). */
  field?: FieldFn
}

/**
 * `.chaps` — 3 kapitoly ako „stacking cards“: `.chap` je CSS sticky
 * len vo vnútri `.chaps`, takže nasledujúca sekcia ich prekryje. Na mobile bez sticky.
 */
export function Chapters({ chapters, trainers, slots, site, field }: Props) {
  if (!chapters?.length) return null
  const ctx: Ctx = { site, trainers, weekly: weeklyTrainingsLabel(slots), field }
  return (
    <div className="chaps">
      {chapters.map((chapter, index) =>
        chapter.layout === 'split' ? (
          <ChapterSplit key={chapter.id ?? index} chapter={chapter} index={index} ctx={ctx} />
        ) : (
          <ChapterBg key={chapter.id ?? index} chapter={chapter} index={index} ctx={ctx} />
        ),
      )}
    </div>
  )
}
