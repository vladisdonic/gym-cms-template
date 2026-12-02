/**
 * Kvíz „Nájdi svoj tréning“: logika výberu z návrhu (`result`, `left`),
 * texty sú v CMS (global `quiz`). Kľúče otázok a odpovedí sú v CMS len na čítanie.
 */
import { HOME_BOTTOM } from './copy'
import { getActiveSlots, type Slot, summary, summaryText } from './schedule'

export const QUIZ_RESULT_KEYS = ['deti', 'juniori', 'pokrocili', 'zaciatocnici'] as const
export type QuizResultKey = (typeof QUIZ_RESULT_KEYS)[number]

/** Odpovede podľa kľúča otázky (`age`, `lvl`, `goal`); `null` = nezodpovedané. */
export type QuizAnswers = Readonly<Record<string, string | null | undefined>>

/**
 * Výsledok podľa návrhu: dieťa → Deti, junior → Juniori, „Chcem zápasiť“ alebo „Súťaž“ →
 * Pokročilí a zápasníci, inak Začiatočníci. Vek má prednosť pred skúsenosťami a cieľom.
 */
export const quizResultKey = (answers: QuizAnswers): QuizResultKey => {
  if (answers.age === 'deti') return 'deti'
  if (answers.age === 'mladez') return 'juniori'
  if (answers.lvl === 'zapasy' || answers.goal === 'sutaz') return 'pokrocili'
  return 'zaciatocnici'
}

/** Počet nezodpovedaných otázok. */
export const answersLeft = (questionKeys: readonly string[], answers: QuizAnswers): number =>
  questionKeys.filter((key) => !answers[key]).length

/** `quiz.hint` s `{otazky}` → „Odpovedz na tri otázky / ešte dve otázky / poslednú otázku…“. */
export const quizHint = (template: string, left: number): string => {
  const { left: words } = HOME_BOTTOM.quiz
  const phrase = left === 1 ? words[1] : left === 2 ? words[2] : words.other
  return template.replaceAll('{otazky}', phrase)
}

type ResultTraining = { id: number; name: string; whenOverride?: string | null }

/** Výsledok z CMS: `trainings` sú pri depth ≥ 1 dokumenty, inak len id (tie sa preskočia). */
export type QuizResultData = {
  when?: string | null
  trainings?: ReadonlyArray<number | ResultTraining> | null
}

/**
 * Riadky „kedy“ výsledku. Ak sú naviazané tréningy, počítajú sa z rozvrhu platného v deň `date`
 * (`summary` / `whenOverride`); jeden tréning = len čas, viac = „Názov — čas“ na riadok.
 * Tréning bez slotov sa vynechá; keď neostane nič, platí text `when` z CMS. Prázdne → [].
 */
export const quizWhen = (
  result: QuizResultData,
  slots: readonly Slot[],
  date: Date | string = new Date(),
): string[] => {
  const trainings = (result.trainings ?? []).filter(
    (t): t is ResultTraining => typeof t === 'object' && t !== null,
  )
  if (trainings.length) {
    const active = getActiveSlots(slots, date)
    const lines = trainings
      .map((t) => ({ name: t.name, text: summaryText(summary(t, active)) }))
      .filter((l): l is { name: string; text: string } => Boolean(l.text))
    if (lines.length === 1) return [lines[0].text]
    if (lines.length > 1)
      return lines.map((l) => `${l.name}${HOME_BOTTOM.quiz.trainingSep}${l.text}`)
  }
  const when = result.when?.trim()
  return when ? [when] : []
}
