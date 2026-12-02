import type { ReactNode } from 'react'

/**
 * Karta prehľadu: nadpis s voliteľným údajom vpravo nad orámovaným telom (návrh ,
 * „Čaká na teba“). Používajú ju vstavané karty aj projektové widgety, aby mal prehľad
 * jeden vzhľad.
 */
export function DashboardCard({
  title,
  aside,
  children,
}: {
  title: ReactNode
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="kit-card">
      <header className="kit-card__head">
        <h2 className="kit-card__title">{title}</h2>
        {aside && <span className="kit-card__aside">{aside}</span>}
      </header>
      <div className="kit-card__body">{children}</div>
    </section>
  )
}

export type DashboardTagTone = 'green' | 'blue' | 'amber' | 'pink' | 'purple' | 'gray' | 'accent'

/**
 * Malý farebný štítok do widgetov (kategória, stav) — rovnaký `.kit-pill` ako v tabuľke
 * (list.css), aby štítky vyzerali v celom admine rovnako.
 */
export function DashboardTag({
  tone = 'gray',
  children,
}: {
  tone?: DashboardTagTone
  children: ReactNode
}) {
  return <span className={`kit-pill kit-pill--${tone}`}>{children}</span>
}

/** Zoznam riadkov vo widgete (`<ul>`), napr. termíny rozvrhu. */
export function DashboardRows({ children }: { children: ReactNode }) {
  return <ul className="kit-rows">{children}</ul>
}

/**
 * Riadok widgetu: čas vľavo (mono), názov, voliteľný popis a údaj vpravo.
 * `state`: `current` = zvýraznený (prebieha), `past` = stlmený (už bol).
 */
export function DashboardRow({
  time,
  title,
  meta,
  aside,
  state,
}: {
  time: ReactNode
  title: ReactNode
  meta?: ReactNode
  aside?: ReactNode
  state?: 'current' | 'past'
}) {
  return (
    <li
      className={state ? `kit-row kit-row--${state}` : 'kit-row'}
      aria-current={state === 'current' ? 'time' : undefined}
    >
      <span className="kit-row__time">{time}</span>
      <span className="kit-row__title">
        {title}
        {meta && <span className="kit-row__meta">{meta}</span>}
      </span>
      {aside ?? <span />}
    </li>
  )
}
