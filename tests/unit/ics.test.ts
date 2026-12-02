import { describe, expect, it } from 'vitest'

import { toFirstTrainingSlots } from '@/lib/firstTraining'
import {
  buildIcs,
  escapeText,
  firstTrainingIcs,
  foldLine,
  ICS_PATH,
  icsHref,
  localStamp,
  utcStamp,
} from '@/lib/ics'
import type { Slot, Weekday } from '@/lib/schedule'

import { SLOTS, TRAININGS } from '../../scripts/seed/content'

// .ics prvého tréningu (plán 7.3, RFC 5545).

const allSlots: Slot[] = SLOTS.map((s, i) => {
  const t = TRAININGS.find((tr) => tr.name === s.training)!
  return {
    id: i + 1,
    weekday: s.weekday as Weekday,
    time: s.time,
    training: {
      id: TRAININGS.indexOf(t) + 1,
      name: t.name,
      slug: t.slug,
      category: t.category,
      durationMinutes: t.name === 'Ženský tréning' ? 90 : t.durationMinutes,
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
const slots = toFirstTrainingSlots(allSlots)
const find = (name: string, weekday: number, time?: string) =>
  allSlots.find(
    (s) => s.training.name === name && s.weekday === weekday && (!time || s.time === time),
  )!

const TEXTS = {
  summary: 'Prvý tréning – {nazov} (Gym Starter)',
  location: 'Gym Starter, [Budova], Ulica 1, Mesto',
  description: 'Prvý tréning je zadarmo. Zober si športové oblečenie, vodu a uterák.',
}
const NOW = Date.parse('2026-11-12T16:00:00+01:00')

const ics = (slot: string | null, date: string | null, closures: string[] = []) =>
  firstTrainingIcs({ slot, date, slots, closures, texts: TEXTS, now: NOW })

/** Minimálny parser RFC 5545: rozbalí zalomené riadky a vráti komponenty s vlastnosťami. */
type Prop = { name: string; params: Record<string, string>; value: string }
const parse = (text: string) => {
  expect(text.endsWith('\r\n')).toBe(true)
  const physical = text.slice(0, -2).split('\r\n')
  for (const line of physical) {
    expect(line).not.toMatch(/[\r\n]/)
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  }
  const lines = physical.reduce<string[]>((acc, line) => {
    if (line.startsWith(' ')) acc[acc.length - 1] += line.slice(1)
    else acc.push(line)
    return acc
  }, [])
  const root: { name: string; props: Prop[]; children: unknown[] }[] = []
  const stack: { name: string; props: Prop[]; children: unknown[] }[] = []
  for (const line of lines) {
    const colon = line.indexOf(':')
    const [name, ...params] = line.slice(0, colon).split(';')
    const value = line.slice(colon + 1)
    if (name === 'BEGIN') {
      const comp = { name: value, props: [] as Prop[], children: [] as unknown[] }
      ;(stack.at(-1)?.children ?? root).push(comp)
      stack.push(comp)
    } else if (name === 'END') {
      expect(stack.pop()?.name).toBe(value)
    } else {
      stack.at(-1)!.props.push({
        name,
        params: Object.fromEntries(params.map((p) => p.split('=') as [string, string])),
        value,
      })
    }
  }
  expect(stack).toHaveLength(0)
  return root
}
type Comp = ReturnType<typeof parse>[number]
const prop = (c: Comp, name: string) => c.props.find((p) => p.name === name)
const child = (c: Comp, name: string) => (c.children as Comp[]).find((x) => x.name === name)!
const unescape = (v: string) => v.replace(/\\([\\;,])/g, '$1').replace(/\\n/gi, '\n')

describe('escapeText a foldLine', () => {
  it('escapuje \\ ; , a nové riadky', () => {
    expect(escapeText('a\\b; c, d\ne\r\nf')).toBe('a\\\\b\\; c\\, d\\ne\\nf')
  })

  it('zalamuje na 75 oktetov podľa UTF-8 a nedelí znaky', () => {
    expect(foldLine('x'.repeat(75))).toBe('x'.repeat(75))
    expect(foldLine('x'.repeat(76))).toBe(`${'x'.repeat(75)}\r\n x`)
    const long = `DESCRIPTION:${'žšč'.repeat(40)}`
    const folded = foldLine(long)
    for (const line of folded.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    }
    expect(
      folded
        .split('\r\n')
        .map((l, i) => (i ? l.slice(1) : l))
        .join(''),
    ).toBe(long)
  })

  it('formáty času', () => {
    expect(localStamp(Date.parse('2026-11-14T16:00:00Z'))).toBe('20261114T170000')
    expect(localStamp(Date.parse('2026-07-01T16:00:00Z'))).toBe('20260701T180000')
    expect(utcStamp(Date.parse('2026-11-13T09:15:30.250Z'))).toBe('20261113T091530Z')
  })

  it('icsHref', () => {
    expect(icsHref(12, '2026-11-14')).toBe(`${ICS_PATH}?slot=12&date=2026-11-14`)
  })
})

describe('firstTrainingIcs — obsah udalosti', () => {
  it('kurz pre začiatočníkov v piatok: VTIMEZONE, TZID, DTEND +60 min, UTC DTSTAMP, texty', () => {
    const zac = find('Kurz pre začiatočníkov', 5)
    const res = ics(String(zac.id), '2026-11-13')
    expect(res.status).toBe(200)
    const [cal] = parse(res.body)
    expect(cal.name).toBe('VCALENDAR')
    expect(prop(cal, 'VERSION')?.value).toBe('2.0')
    expect(prop(cal, 'PRODID')?.value).toBeTruthy()

    const tz = child(cal, 'VTIMEZONE')
    expect(prop(tz, 'TZID')?.value).toBe('Europe/Bratislava')
    expect(prop(child(tz, 'STANDARD'), 'TZOFFSETTO')?.value).toBe('+0100')
    expect(prop(child(tz, 'DAYLIGHT'), 'TZOFFSETTO')?.value).toBe('+0200')

    const ev = child(cal, 'VEVENT')
    expect(prop(ev, 'DTSTART')).toEqual({
      name: 'DTSTART',
      params: { TZID: 'Europe/Bratislava' },
      value: '20261113T170000',
    })
    expect(prop(ev, 'DTEND')).toMatchObject({
      params: { TZID: 'Europe/Bratislava' },
      value: '20261113T180000',
    })
    expect(prop(ev, 'DTSTAMP')?.value).toBe('20261112T150000Z')
    expect(prop(ev, 'UID')?.value).toBe(`prvy-trening-20261113T1700-${zac.id}@example.com`)
    expect(prop(ev, 'SUMMARY')?.value).toBe('Prvý tréning – Kurz pre začiatočníkov (Gym Starter)')
    expect(prop(ev, 'LOCATION')?.value).toBe('Gym Starter\\, [Budova]\\, Ulica 1\\, Mesto')
    expect(unescape(prop(ev, 'DESCRIPTION')!.value)).toBe(TEXTS.description)
  })

  it('DTEND podľa durationMinutes (90 min) a ranný čas „9:00“ s nulou', () => {
    const zena = find('Ženský tréning', 2)
    const [cal] = parse(ics(String(zena.id), '2026-11-17').body)
    const ev = child(cal, 'VEVENT')
    expect(prop(ev, 'DTSTART')?.value).toBe('20261117T173000')
    expect(prop(ev, 'DTEND')?.value).toBe('20261117T190000')

    const sun = find('Ranný Mix', 7)
    const [cal2] = parse(ics(String(sun.id), '2026-11-15').body)
    expect(prop(child(cal2, 'VEVENT'), 'DTSTART')?.value).toBe('20261115T090000')
  })

  it('bez popisu sa DESCRIPTION vynechá; dlhý text sa zalomí a po rozbalení sedí', () => {
    const zac = find('Kurz pre začiatočníkov', 1)
    const res = firstTrainingIcs({
      slot: String(zac.id),
      date: '2026-11-16',
      slots,
      closures: [],
      texts: { summary: TEXTS.summary, location: 'Ulica 1', description: '  ' },
      now: NOW,
    })
    const [cal] = parse(res.body)
    expect(prop(child(cal, 'VEVENT'), 'DESCRIPTION')).toBeUndefined()

    const long = 'Prvý tréning je zadarmo; príď v pohodlnom oblečení.\nŠtart o 17:00, '.repeat(4)
    const res2 = firstTrainingIcs({
      slot: String(zac.id),
      date: '2026-11-16',
      slots,
      closures: [],
      texts: { ...TEXTS, description: long },
      now: NOW,
    })
    expect(res2.body).toMatch(/\r\n /) // zalomené
    const [cal2] = parse(res2.body)
    expect(unescape(prop(child(cal2, 'VEVENT'), 'DESCRIPTION')!.value)).toBe(long.trim())
  })

  it('celý súbor používa CRLF a žiadne holé LF', () => {
    const body = ics(String(find('Ranný Mix', 4, '18:30').id), '2026-11-12').body
    expect(body.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
  })
})

describe('firstTrainingIcs — validácia parametrov proti rozvrhu', () => {
  const zac = find('Kurz pre začiatočníkov', 5)

  it.each([
    [null, '2026-11-13'],
    [String(zac.id), null],
    ['abc', '2026-11-13'],
    ['0', '2026-11-13'],
    ['-3', '2026-11-13'],
    ['1.5', '2026-11-13'],
    [String(zac.id), '13. 11. 2026'],
    [String(zac.id), '2026-02-30'],
    [String(zac.id), '2026-11-13T17:00'],
  ])('zlý zápis slot=%s date=%s → 400', (slot, date) => {
    expect(ics(slot, date).status).toBe(400)
  })

  it('termín mimo rozvrhu → 404', () => {
    // iný deň v týždni
    expect(ics(String(zac.id), '2026-11-14').status).toBe(404)
    // neexistujúci slot
    expect(ics('9999', '2026-11-13').status).toBe(404)
    // vylúčený slot (7:00 Ranný Mix) a tréning bez prvého tréningu (Thai Fight)
    expect(ics(String(find('Ranný Mix', 5 - 1, '07:00').id), '2026-11-12').status).toBe(404)
    expect(ics(String(find('Thai Fight', 5).id), '2026-11-13').status).toBe(404)
    // sviatok
    expect(ics(String(zac.id), '2026-11-13', ['2026-11-13']).status).toBe(404)
    // mimo okna dnes − 1 … dnes + 15
    expect(ics(String(zac.id), '2026-11-06').status).toBe(404)
    expect(ics(String(zac.id), '2026-12-04').status).toBe(404)
  })
})

describe('buildIcs', () => {
  it('udalosť cez zmenu času: koniec sa počíta od okamihu začiatku', () => {
    // 25. 10. 2026 1:30 SELČ + 120 min = 2:30 SEČ (hodina sa zopakuje)
    const start = Date.parse('2026-10-25T01:30:00+02:00')
    const [cal] = parse(
      buildIcs({ uid: 'x@y', start, end: start + 120 * 60_000, stamp: start, summary: 'T' }),
    )
    const ev = child(cal, 'VEVENT')
    expect(prop(ev, 'DTSTART')?.value).toBe('20261025T013000')
    expect(prop(ev, 'DTEND')?.value).toBe('20261025T023000')
    expect(prop(ev, 'DTSTAMP')?.value).toBe('20261024T233000Z')
  })
})
