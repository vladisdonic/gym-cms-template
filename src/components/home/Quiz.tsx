'use client'

import React, { useRef, useState } from 'react'

import { Btn } from '@/components/ui/Btn'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { MultiLine } from '@/components/ui/MultiLine'
import { Opt } from '@/components/ui/Opt'
import { HOME_BOTTOM } from '@/lib/copy'
import {
  answersLeft,
  type QuizAnswers,
  type QuizResultKey,
  quizHint,
  quizResultKey,
} from '@/lib/quiz'

export type QuizQuestion = {
  key: string
  label: string
  options: { key: string; label: string }[]
}

export type QuizResultView = { name: string; desc: string; when: string[] }

export type QuizProps = {
  eyebrow: string
  title: string
  questions: QuizQuestion[]
  hint: string
  resultKicker: string
  results: Record<QuizResultKey, QuizResultView>
  ctaLabel: string
  resetLabel: string
}

/**
 * 06 — Nájdi svoj tréning `#rezervacia .quiz`. Nič sa neodosiela:
 * tri výbery tlačidlami `.opt` (`aria-pressed`), výsledok v `aria-live` oblasti.
 */
export function Quiz(props: QuizProps) {
  const { questions, results } = props
  const [answers, setAnswers] = useState<QuizAnswers>({})
  const rootRef = useRef<HTMLDivElement>(null)

  const left = answersLeft(
    questions.map((q) => q.key),
    answers,
  )
  const result = left === 0 ? results[quizResultKey(answers)] : null

  const reset = () => {
    setAnswers({})
    // Tlačidlo „Začať znova“ zmizne — focus späť na prvú odpoveď.
    rootRef.current?.querySelector<HTMLButtonElement>('.opts .opt')?.focus()
  }

  return (
    <div id="rezervacia" className="quiz" role="group" aria-labelledby="kviz" ref={rootRef}>
      <div className="quiz-head">
        <Eyebrow>{props.eyebrow}</Eyebrow>
        <h2 className="d fs-quiz" id="kviz">
          <MultiLine text={props.title} />
        </h2>
      </div>
      {questions.map((q, i) => {
        const labelId = `kviz-${q.key}`
        return (
          <div key={q.key} className="q">
            <p className="m" id={labelId}>
              {HOME_BOTTOM.quiz.questionNo(i + 1)}
              {q.label}
            </p>
            <div className="opts" role="group" aria-labelledby={labelId}>
              {q.options.map((o) => (
                <Opt
                  key={o.key}
                  on={answers[q.key] === o.key}
                  onClick={() => setAnswers((a) => ({ ...a, [q.key]: o.key }))}
                >
                  {o.label}
                </Opt>
              ))}
            </div>
          </div>
        )
      })}
      <div className="result" aria-live="polite">
        {result ? (
          <div className="result-in">
            <p className="m">{props.resultKicker}</p>
            <p className="d fs-d56">{result.name}</p>
            <p className="result-desc">{result.desc}</p>
            {!!result.when.length && (
              <p className="m">
                <MultiLine text={result.when.join('\n')} />
              </p>
            )}
            <div className="result-ctas">
              <Btn solid href="/prvy-trening">
                {props.ctaLabel}
              </Btn>
              <button type="button" className="opt" onClick={reset}>
                {props.resetLabel}
              </button>
            </div>
          </div>
        ) : (
          <p className="result-hint">{quizHint(props.hint, left)}</p>
        )}
      </div>
    </div>
  )
}
