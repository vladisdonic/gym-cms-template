import { describe, expect, it } from 'vitest'

import { supportLead } from '@/lib/citySupport'
import { HOME_BOTTOM } from '@/lib/copy'
import {
  answersLeft,
  QUIZ_RESULT_KEYS,
  type QuizAnswers,
  quizHint,
  quizResultKey,
  quizWhen,
} from '@/lib/quiz'
import type { Slot, Weekday } from '@/lib/schedule'

import { globalData, type Refs, SLOTS, TRAININGS } from '../../scripts/seed/content'

const refs: Refs = { media: () => 1, training: () => 1, fighter: () => 1 }
const { quiz, 'city-support': citySupport } = globalData(refs)

const questionKeys = quiz.questions!.map((q) => q.key)
const optionKeys = (key: string) => [
  null,
  ...quiz.questions!.find((q) => q.key === key)!.options!.map((o) => o.key),
]

/** Všetkých 64 kombinácií (3 odpovede + nezodpovedané pre každú otázku). */
const combinations: QuizAnswers[] = optionKeys('age').flatMap((age) =>
  optionKeys('lvl').flatMap((lvl) => optionKeys('goal').map((goal) => ({ age, lvl, goal }))),
)

describe('kvíz — otázky v seede', () => {
  it('tri otázky s pevnými kľúčmi a tromi odpoveďami', () => {
    expect(questionKeys).toEqual(['age', 'lvl', 'goal'])
    for (const q of quiz.questions!) {
      expect(q.options!).toHaveLength(3)
      expect(q.options!.every((o) => o.key && o.label)).toBe(true)
    }
  })

  it('každý výsledok má názov, popis a zástupný text termínu', () => {
    for (const key of QUIZ_RESULT_KEYS) {
      const r = quiz.results[key]
      expect(r.name, key).toBeTruthy()
      expect(r.desc, key).toBeTruthy()
      expect(r.when, key).toBeTruthy()
    }
  })
})

/** Pravidlo výberu skupiny: vek má prednosť, dospelí podľa skúseností a cieľa. */
const expectedKey = ({ age, lvl, goal }: QuizAnswers) => {
  if (age === 'deti') return 'deti'
  if (age === 'mladez') return 'juniori'
  return lvl === 'zapasy' || goal === 'sutaz' ? 'pokrocili' : 'zaciatocnici'
}

describe('quizResultKey — všetky kombinácie odpovedí', () => {
  it.each(combinations.map((a) => [JSON.stringify(a), a] as const))(
    'výsledok pre %s',
    (_, answers) => {
      expect(quizResultKey(answers)).toBe(expectedKey(answers))
    },
  )

  it('vek má prednosť: dieťa / junior aj pri „Chcem zápasiť“ a „Súťaž“', () => {
    expect(quizResultKey({ age: 'deti', lvl: 'zapasy', goal: 'sutaz' })).toBe('deti')
    expect(quizResultKey({ age: 'mladez', lvl: 'zapasy', goal: 'sutaz' })).toBe('juniori')
  })

  it('dospelý: zápasy alebo súťaž → pokročilí, inak začiatočníci', () => {
    expect(quizResultKey({ age: 'dospely', lvl: 'zapasy', goal: 'kondicia' })).toBe('pokrocili')
    expect(quizResultKey({ age: 'dospely', lvl: 'nula', goal: 'sutaz' })).toBe('pokrocili')
    expect(quizResultKey({ age: 'dospely', lvl: 'trochu', goal: 'sebavedomie' })).toBe(
      'zaciatocnici',
    )
  })
})

describe('answersLeft + quizHint', () => {
  it('počet nezodpovedaných otázok', () => {
    expect(answersLeft(questionKeys, {})).toBe(3)
    expect(answersLeft(questionKeys, { age: 'deti' })).toBe(2)
    expect(answersLeft(questionKeys, { age: 'deti', goal: 'sutaz' })).toBe(1)
    expect(answersLeft(questionKeys, { age: 'deti', lvl: null, goal: 'sutaz' })).toBe(1)
    expect(answersLeft(questionKeys, { age: 'deti', lvl: 'nula', goal: 'sutaz' })).toBe(0)
  })

  it('texty `left` pre 1, 2 a viac otázok', () => {
    expect(HOME_BOTTOM.quiz.left[1]).toBeTruthy()
    expect(HOME_BOTTOM.quiz.left[2]).toBeTruthy()
    expect(HOME_BOTTOM.quiz.left.other).toBeTruthy()
  })

  it('výzva zo seedu sa skladá do vety', () => {
    const sentence = 'a ukážeme ti skupinu a termín prvého tréningu zadarmo.'
    expect(quizHint(quiz.hint, 3)).toBe(`Odpovedz na tri otázky ${sentence}`)
    expect(quizHint(quiz.hint, 2)).toBe(`Odpovedz na ešte dve otázky ${sentence}`)
    expect(quizHint(quiz.hint, 1)).toBe(`Odpovedz na poslednú otázku ${sentence}`)
  })

  it('šablóna bez tokenu ostane nezmenená', () => {
    expect(quizHint('Vyber odpovede.', 2)).toBe('Vyber odpovede.')
  })
})

describe('quizWhen — „kedy“ z CMS alebo z rozvrhu', () => {
  const trainingId = (name: string) => TRAININGS.findIndex((t) => t.name === name) + 1
  const training = (name: string, whenOverride: string | null = null) => ({
    id: trainingId(name),
    name,
    whenOverride,
  })
  const slots: Slot[] = SLOTS.map((s, i) => {
    const t = TRAININGS.find((tr) => tr.name === s.training)!
    return {
      id: i + 1,
      weekday: s.weekday as Weekday,
      time: s.time,
      training: {
        id: trainingId(t.name),
        name: t.name,
        slug: t.slug ?? '',
        category: t.category,
        durationMinutes: t.durationMinutes ?? 90,
        firstTrainingAudience: t.firstTrainingAudience ?? [],
        order: t.order ?? 0,
      },
      trainerName: null,
      validFrom: '2026-09-01',
      validTo: null,
      excludeFromFirstTraining: Boolean(s.exclude),
      note: null,
    }
  })
  const day = '2026-11-13'

  it('bez tréningov = text zo seedu „[Dni a čas tréningu]“', () => {
    expect(quizWhen(quiz.results.zaciatocnici, slots, day)).toEqual(['[Dni a čas tréningu]'])
  })

  it('prázdne „kedy“ bez tréningov → nič', () => {
    expect(quizWhen({ when: '  ', trainings: [] }, slots, day)).toEqual([])
    expect(quizWhen({}, slots, day)).toEqual([])
  })

  it('jeden tréning → summaryText ako v skupinách Tréningov', () => {
    const result = { when: 'x', trainings: [training('Kurz pre začiatočníkov')] }
    expect(quizWhen(result, slots, day)).toEqual(['Po · St · Pi 17:00'])
    expect(quizWhen({ trainings: [training('Ranný Mix')] }, slots, day)).toEqual([
      'Po – Št 7:00 · Ut · Št 18:30 · Ne 9:00',
    ])
  })

  it('viac tréningov → „Názov — čas“ na riadok v poradí z CMS', () => {
    const result = { trainings: [training('Deti 10 – 12 rokov'), training('Deti do 9 rokov')] }
    expect(quizWhen(result, slots, day)).toEqual([
      'Deti 10 – 12 rokov — Po · St 16:30',
      'Deti do 9 rokov — Ut · Št 16:30',
    ])
  })

  it('whenOverride tréningu má prednosť pred rozvrhom', () => {
    const result = { trainings: [training('Thai Fight', 'Podľa dohody s trénerom')] }
    expect(quizWhen(result, slots, day)).toEqual(['Podľa dohody s trénerom'])
  })

  it('tréning bez platných slotov sa vynechá; keď neostane nič, platí text z CMS', () => {
    const before = '2026-08-31' // rozvrh platí od 1. 9. 2026
    const result = { when: '[Dni a čas tréningu]', trainings: [training('Thai Fight')] }
    expect(quizWhen(result, slots, before)).toEqual(['[Dni a čas tréningu]'])
    const mixed = { trainings: [training('Thai Fight'), { id: 999, name: 'Bez slotov' }] }
    expect(quizWhen(mixed, slots, day)).toEqual(['Po · St · Pi 17:00'])
  })

  it('nenaplnené id vzťahu (depth 0) sa ignoruje', () => {
    expect(quizWhen({ when: 'Po 18:00', trainings: [1, 2] }, slots, day)).toEqual(['Po 18:00'])
  })
})

describe('supportLead — šablóna podpory mesta', () => {
  it('seed dá vetu so sumou a rokom', () => {
    const lead = supportLead(citySupport.lead, citySupport.amount, citySupport.year)
    expect(lead).toBe('za finančnú podporu vo výške 100 € v roku 2026.')
  })

  it('väčšia suma s oddeľovačom tisícov a desatinnou čiarkou', () => {
    expect(supportLead('{suma} € / {rok}', 1500, 2027)).toBe('1 500 € / 2027')
    expect(supportLead('{suma} €', 258.5, 2026)).toBe('258,5 €')
  })
})
