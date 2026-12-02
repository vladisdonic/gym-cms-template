import React from 'react'

import { Section } from '@/components/layout/Section'
import { HOME_BOTTOM } from '@/lib/copy'
import { QUIZ_RESULT_KEYS, type QuizResultKey, quizWhen } from '@/lib/quiz'
import type { Slot } from '@/lib/schedule'
import type { Quiz as QuizData, Tournament } from '@/payload-types'

import { Poster } from './Poster'
import { Quiz, type QuizResultView } from './Quiz'

import '@/styles/home-bottom.css'

/**
 * Sekcia `.duo` „Turnaj a výber tréningu“: plagát + 06 kvíz.
 * „Kedy“ výsledkov kvízu sa počíta pri renderi z rozvrhu platného v daný deň (ako počet
 * tréningov v kapitole 01) — klient dostane len hotové texty.
 */
export function PosterQuiz({
  tournament,
  quiz,
  slots,
}: {
  tournament: Tournament
  quiz: QuizData
  slots: readonly Slot[]
}) {
  const results = Object.fromEntries(
    QUIZ_RESULT_KEYS.map((key) => {
      const r = quiz.results[key]
      return [key, { name: r.name, desc: r.desc, when: quizWhen(r, slots) }]
    }),
  ) as Record<QuizResultKey, QuizResultView>

  const questions = (quiz.questions ?? []).map((q) => ({
    key: q.key,
    label: q.label,
    options: (q.options ?? []).map((o) => ({ key: o.key, label: o.label })),
  }))

  return (
    <Section glow="none" className="wrap duo-sec" aria-label={HOME_BOTTOM.duoLabel}>
      <div className="duo">
        <Poster tournament={tournament} />
        <Quiz
          eyebrow={quiz.eyebrow}
          title={quiz.title}
          questions={questions}
          hint={quiz.hint}
          resultKicker={quiz.resultKicker}
          results={results}
          ctaLabel={quiz.ctaLabel}
          resetLabel={quiz.resetLabel}
        />
      </div>
    </Section>
  )
}
