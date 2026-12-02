import { type JSXConvertersFunction, RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'

import { Section } from '@/components/layout/Section'
import { animAttr } from '@/components/ui/anim'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { FieldArea } from '@/components/ui/FieldArea'
import { globalFields, within } from '@/lib/fieldFocus'
import type { Home } from '@/payload-types'

type Rich = Home['story']['lead']

/** Odseky príbehu: každý `<p>` je `.story-p` s animáciou `rise`; kurzíva = `<em>` svetlou farbou. */
const storyParagraph =
  (className: string): JSXConvertersFunction =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    paragraph: ({ node, nodesToJSX }) => (
      <p className={className} {...animAttr('rise')}>
        {nodesToJSX({ nodes: node.children })}
      </p>
    ),
  })

const leadConverters = storyParagraph('story-p')
const followConverters = storyParagraph('story-p story-p--mute')

function StoryText({ data, converters }: { data: Rich; converters: JSXConvertersFunction }) {
  return <RichText data={data} converters={converters} disableContainer />
}

/** `section#klub` Príbeh klubu: 2 odseky z Lexicalu a 4 fakty. */
export async function Story({ story }: { story: Home['story'] }) {
  const f = within(await globalFields('home'), 'story')
  return (
    <Section glow="none" id="klub" className="wrap story" aria-labelledby="pribeh">
      <div className="story-grid g-m1">
        <div className="story-side">
          <Eyebrow id="pribeh" field={f('eyebrow')}>
            {story.eyebrow}
          </Eyebrow>
        </div>
        <div className="story-text">
          <FieldArea field={f('lead')}>
            <StoryText data={story.lead} converters={leadConverters} />
          </FieldArea>
          <FieldArea field={f('follow')}>
            <StoryText data={story.follow} converters={followConverters} />
          </FieldArea>
        </div>
      </div>
      {story.facts && story.facts.length > 0 && (
        <div className="story-facts g-m2">
          {story.facts.map((fact, i) => (
            <div key={fact.id ?? fact.value} className="story-fact" {...animAttr('rise')}>
              <p className="d fs-fact" {...f(`facts.${i}.value`)}>
                {fact.value}
              </p>
              <p className="m" {...f(`facts.${i}.label`)}>
                {fact.label}
              </p>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}
