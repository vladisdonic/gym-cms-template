import type { Field } from 'payload'

import { hrefField } from '@/fields/link'
import { imageRef } from '@/fields/imageRef'
import { multilineText } from '@/fields/multilineText'
import { seo } from '@/fields/seo'

import { buttonLabel, contentGlobal, pageHero, sectionHead, textList } from './shared'

const ctaBand = (): Field[] => [
  { name: 'kicker', label: 'Horný popis', type: 'text' },
  multilineText({ name: 'title', label: 'Nadpis', required: true }),
  buttonLabel('primaryLabel', 'Hlavné tlačidlo'),
]

/** Stránka /treningy. Rozvrh je v kolekcii Rozvrh, cenník v globale Cenník. */
export const TrainingsPage = contentGlobal({
  slug: 'trainings-page',
  label: 'Stránka Tréningy',
  description: 'Stránka /treningy. Termíny sú v Rozvrhu, ceny v Cenníku.',
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hlavička',
          name: 'hero',
          fields: [
            ...pageHero(),
            {
              type: 'row',
              fields: [
                buttonLabel('primaryLabel', 'Tlačidlo rozvrh'),
                buttonLabel('secondaryLabel', 'Tlačidlo prvý tréning'),
              ],
            },
            imageRef({ name: 'image', label: 'Fotka', required: true }),
          ],
        },
        { label: 'Skupiny', name: 'groups', fields: sectionHead() },
        {
          label: 'Rozvrh',
          name: 'schedule',
          fields: [
            ...sectionHead({ text: false }),
            {
              name: 'validLabel',
              label: 'Platnosť rozvrhu',
              type: 'text',
              admin: { placeholder: 'Platný od 09/2026' },
            },
            { name: 'note', label: 'Poznámka pod rozvrhom', type: 'textarea' },
          ],
        },
        {
          label: 'Sviatky a výpadky',
          fields: [
            {
              name: 'closures',
              label: 'Dni bez tréningu',
              type: 'array',
              labels: { singular: 'Deň', plural: 'Dni' },
              admin: {
                description:
                  'Sviatky a výpadky: prvý tréning tieto dni neponúkne, v rozvrhu sa zobrazí poznámka.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'date',
                      label: 'Dátum',
                      type: 'date',
                      required: true,
                      admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd. M. yyyy' } },
                    },
                    {
                      name: 'note',
                      label: 'Poznámka',
                      type: 'text',
                      admin: { placeholder: 'Sviatok — bez tréningu' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Priebeh tréningu',
          name: 'rounds',
          fields: [
            ...sectionHead(),
            {
              name: 'items',
              label: 'Kolá',
              type: 'array',
              minRows: 1,
              maxRows: 4,
              labels: { singular: 'Kolo', plural: 'Kolá' },
              fields: [
                imageRef({ name: 'photo', label: 'Fotka', required: true }),
                { name: 'title', label: 'Nadpis', type: 'text', required: true },
                { name: 'text', label: 'Text', type: 'textarea', required: true },
              ],
            },
          ],
        },
        {
          label: 'Prídeš prvýkrát?',
          name: 'firstVisit',
          fields: [
            ...sectionHead({ text: false }),
            { name: 'bringTitle', label: 'Nadpis „Čo si zobrať“', type: 'text', required: true },
            textList('bring', 'Čo si zobrať', { max: 6 }),
            { name: 'findTitle', label: 'Nadpis „Ako nás nájdeš“', type: 'text', required: true },
            {
              name: 'find',
              label: 'Ako nás nájdeš',
              type: 'array',
              maxRows: 6,
              labels: { singular: 'Bod', plural: 'Body' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'letter', label: 'Písmeno', type: 'text', required: true },
                    { name: 'text', label: 'Text', type: 'text', required: true },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'linkLabel', label: 'Text odkazu', type: 'text' },
                    hrefField('linkHref', 'URL odkazu'),
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Časté otázky',
          name: 'faq',
          fields: [
            ...sectionHead({ text: false }),
            {
              name: 'items',
              label: 'Otázky',
              type: 'array',
              labels: { singular: 'Otázka', plural: 'Otázky' },
              fields: [
                { name: 'q', label: 'Otázka', type: 'text', required: true },
                { name: 'a', label: 'Odpoveď', type: 'textarea', required: true },
                { name: 'open', label: 'Predvolene otvorená', type: 'checkbox' },
              ],
            },
          ],
        },
        { label: 'Výzva na konci', name: 'cta', fields: ctaBand() },
        { label: 'SEO', fields: [seo()] },
      ],
    },
  ],
})

const whoKeys = ['adult', 'zena', 'kid9', 'kid12'] as const

/** Stránka /prvy-trening: výber, vstupenka, .ics. Žiadny formulár. */
export const FirstTraining = contentGlobal({
  slug: 'first-training',
  label: 'Stránka Prvý tréning',
  description: 'Stránka /prvy-trening: výber termínu a vstupenka na prvý tréning.',
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hlavička',
          fields: [
            ...pageHero(),
            imageRef({ name: 'image', label: 'Fotka', required: true }),
            { name: 'askLabel', label: 'Text pri telefóne', type: 'text' },
          ],
        },
        {
          label: 'Výber',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'stepWho', label: 'Krok 1', type: 'text', required: true },
                { name: 'stepWhen', label: 'Krok 2', type: 'text', required: true },
                { name: 'stepDone', label: 'Krok 3', type: 'text', required: true },
              ],
            },
            {
              name: 'who',
              label: 'Kto ide trénovať',
              type: 'array',
              minRows: whoKeys.length,
              maxRows: whoKeys.length,
              labels: { singular: 'Možnosť', plural: 'Možnosti' },
              admin: { description: 'Kľúč určuje, ktoré tréningy sa ponúknu (pole v Tréningoch).' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'key',
                      label: 'Kľúč',
                      type: 'select',
                      required: true,
                      options: [...whoKeys],
                      admin: { readOnly: true },
                    },
                    { name: 'label', label: 'Názov', type: 'text', required: true },
                    { name: 'sub', label: 'Popis', type: 'text' },
                  ],
                },
              ],
            },
            {
              name: 'hint',
              label: 'Výzva pred výberom',
              type: 'text',
              required: true,
            },
            {
              name: 'emptyText',
              label: 'Text, keď nie je žiadny termín',
              type: 'text',
              required: true,
            },
          ],
        },
        {
          label: 'Hotovo',
          fields: [
            {
              name: 'doneTitle',
              label: 'Nadpis',
              type: 'text',
              required: true,
              admin: { description: '„{den}“ sa nahradí napr. „dnes“, „zajtra“, „v pondelok“.' },
            },
            {
              name: 'ticket',
              label: 'Vstupenka',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', label: 'Horný popis', type: 'text', required: true },
                    { name: 'dateLabel', label: 'Popis dátumu', type: 'text', required: true },
                    { name: 'timeLabel', label: 'Popis času', type: 'text', required: true },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'placeLabel', label: 'Popis miesta', type: 'text', required: true },
                    { name: 'place', label: 'Miesto', type: 'text', required: true },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'stubLeft', label: 'Ústrižok vľavo', type: 'text' },
                    { name: 'stubRight', label: 'Ústrižok vpravo', type: 'text' },
                  ],
                },
              ],
            },
            textList('bring', 'Čo si zobrať', { max: 5 }),
            {
              name: 'buttons',
              label: 'Tlačidlá',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    buttonLabel('calendar', 'Pridať do kalendára'),
                    buttonLabel('directions', 'Ako sa k nám dostanem'),
                  ],
                },
              ],
            },
            {
              name: 'ics',
              label: 'Udalosť v kalendári (.ics)',
              type: 'group',
              fields: [
                {
                  name: 'summary',
                  label: 'Názov udalosti',
                  type: 'text',
                  required: true,
                  admin: { description: '„{nazov}“ sa nahradí názvom tréningu.' },
                },
                { name: 'location', label: 'Miesto', type: 'text', required: true },
                { name: 'description', label: 'Popis', type: 'textarea' },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seo()] },
      ],
    },
  ],
})

/** Stránka /blog a spoločné texty článkov. */
export const BlogPage = contentGlobal({
  slug: 'blog-page',
  label: 'Stránka Blog',
  description: 'Stránka /blog a spoločné texty článkov.',
  fields: [
    {
      type: 'tabs',
      tabs: [
        { label: 'Hlavička', name: 'hero', fields: pageHero() },
        {
          label: 'Zoznam',
          fields: [
            {
              name: 'featuredPost',
              label: 'Hlavný článok',
              type: 'relationship',
              relationTo: 'posts',
              admin: {
                description: 'Prázdne = najnovší článok označený ako hlavný, inak najnovší.',
              },
            },
            buttonLabel('featuredLinkLabel', 'Odkaz pri hlavnom článku'),
            { name: 'allTitle', label: 'Nadpis zoznamu', type: 'text', required: true },
            { name: 'emptyText', label: 'Prázdna kategória', type: 'text', required: true },
            {
              name: 'ig',
              label: 'Instagram pás',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'kicker', label: 'Horný popis', type: 'text' },
                    buttonLabel('buttonLabel', 'Tlačidlo'),
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Článok',
          fields: [
            {
              name: 'articleCta',
              label: 'Výzva pod článkom',
              type: 'group',
              fields: [...ctaBand(), buttonLabel('secondaryLabel', 'Druhé tlačidlo')],
            },
            {
              name: 'relatedHeadings',
              label: 'Nadpis súvisiacich článkov',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'zapasy', label: 'Zápasy', type: 'text', required: true },
                    { name: 'turnaj', label: 'Turnaj', type: 'text', required: true },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'trening', label: 'Tréning', type: 'text', required: true },
                    { name: 'klub', label: 'Klub', type: 'text', required: true },
                  ],
                },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seo()] },
      ],
    },
  ],
})
