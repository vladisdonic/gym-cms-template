import type { Config } from 'payload'
import { describe, expect, it } from 'vitest'

import { postBlocks } from '@/blocks'
import { pageBlocks } from '@/blocks/page'
import { Fighters } from '@/collections/Fighters'
import { Media } from '@/collections/Media'
import { Pages } from '@/collections/Pages'
import { Posts } from '@/collections/Posts'
import { ScheduleSlots } from '@/collections/ScheduleSlots'
import { TimelineEntries } from '@/collections/TimelineEntries'
import { Trainers } from '@/collections/Trainers'
import { Trainings } from '@/collections/Trainings'
import { globals } from '@/globals'

// Kit nemá tieto čisté funkcie v exporte balíka; test ich berie priamo zo zdroja.
import { refersTo, type UsageContext } from '../../packages/payload-admin-kit/src/usage/model'
import { usageSources } from '../../packages/payload-admin-kit/src/usage/plugin'

// „Použité na webe“ nad skutočnou schémou projektu: kde všade môže byť fotka,
// tréner a tréning — ak pribudne nové miesto, test ukáže, či ho prechod nájde.

const config = {
  secret: 'x',
  blocks: pageBlocks,
  collections: [Media, Trainers, Trainings, ScheduleSlots, Fighters, TimelineEntries, Posts, Pages],
  globals,
} as unknown as Config

const sources = usageSources(config)
const lookup = (slug: string) => pageBlocks.find((b) => b.slug === slug)
const where = (target: string) => {
  const ctx: UsageContext = { target, id: '1', lookup, richTextBlocks: postBlocks }
  return sources
    .filter((s) => refersTo(s.fields, ctx))
    .map((s) => s.slug)
    .sort()
}

describe('použité na webe — schéma projektu', () => {
  it('fotka: kolekcie s fotkou, článok (aj galéria v texte), stránka cez blok, globaly', () => {
    const found = where('media')
    expect(found).toEqual(
      expect.arrayContaining([
        'fighters',
        'pages',
        'posts',
        'timeline-entries',
        'trainers',
        'home',
        'site',
      ]),
    )
    expect(found).not.toContain('schedule-slots')
  })

  it('galéria v texte článku sa nájde len vďaka blokom richTextu', () => {
    const postsOnly = sources.filter((s) => s.slug === 'posts')
    const bez: UsageContext = { target: 'media', id: '1', lookup, richTextBlocks: [] }
    // Bez blokov richTextu ostane článok nájdený cez titulnú fotku/SEO, ale nie cez text.
    expect(refersTo(postsOnly[0]!.fields, bez)).toBe(true)
    const content = Posts.fields.filter((f) => 'name' in f && f.name === 'content')
    expect(refersTo(content, bez)).toBe(false)
    expect(refersTo(content, { ...bez, richTextBlocks: postBlocks })).toBe(true)
  })

  it('tréner: termíny rozvrhu; tréning: termíny a kvíz', () => {
    expect(where('trainers')).toEqual(['schedule-slots'])
    expect(where('trainings')).toEqual(['quiz', 'schedule-slots'])
  })
})
