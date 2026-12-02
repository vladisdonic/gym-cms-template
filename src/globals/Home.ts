import { imageRef } from '@/fields/imageRef'
import { link, linkFields } from '@/fields/link'
import { multilineText } from '@/fields/multilineText'
import { inlineEditor } from '@/fields/richText'
import { seo } from '@/fields/seo'

import { buttonLabel, contentGlobal, eyebrow, sectionHead } from './shared'

export const Home = contentGlobal({
  slug: 'home',
  label: 'Úvodná stránka',
  description:
    'Sekcie úvodnej stránky. Klubový poriadok, Turnaj, Kvíz, Mapka a Podpora mesta majú vlastné položky.',
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Úvod (video)',
          name: 'hero',
          fields: [
            { name: 'eyebrow', label: 'Nadpis nad titulkom', type: 'text', required: true },
            multilineText({ name: 'title', label: 'Titulok', required: true }),
            { name: 'lede', label: 'Úvodný text', type: 'textarea', required: true },
            buttonLabel('ctaLabel', 'Tlačidlo'),
            {
              type: 'row',
              fields: [
                {
                  name: 'thai',
                  label: 'Thajský nápis',
                  type: 'text',
                  admin: { description: 'Dekoratívny, nečíta sa čítačkou.' },
                },
                {
                  name: 'bgWord',
                  label: 'Slovo v pozadí',
                  type: 'text',
                  admin: { description: 'Veľký nápis za videom.' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'tagLabel', label: 'Štítok videa', type: 'text' },
                { name: 'caption', label: 'Popiska videa', type: 'text' },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'video',
                  label: 'Video',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                  admin: {
                    description:
                      'MP4 (H.264), 1280 × 720, ~4 MB, bez zvuku. Pri výmene nahraď súbor v existujúcej položke Médií. Alt videa = jeho popis.',
                  },
                },
                {
                  name: 'poster',
                  label: 'Náhľad videa (poster)',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                },
              ],
            },
            imageRef({ name: 'sideLeft', label: 'Bočná fotka vľavo', required: true }),
            imageRef({ name: 'sideRight', label: 'Bočná fotka vpravo', required: true }),
          ],
        },
        {
          label: 'Príbeh klubu',
          name: 'story',
          fields: [
            eyebrow(),
            {
              name: 'lead',
              label: 'Prvý odsek',
              type: 'richText',
              editor: inlineEditor,
              required: true,
            },
            {
              name: 'follow',
              label: 'Druhý odsek',
              type: 'richText',
              editor: inlineEditor,
              required: true,
              admin: { description: 'Kurzíva = zvýraznený text svetlou farbou.' },
            },
            {
              name: 'facts',
              label: 'Fakty',
              type: 'array',
              minRows: 4,
              maxRows: 4,
              labels: { singular: 'Fakt', plural: 'Fakty' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'value', label: 'Hodnota', type: 'text', required: true },
                    { name: 'label', label: 'Popis', type: 'text', required: true },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Kapitoly',
          fields: [
            {
              name: 'chapters',
              label: 'Kapitoly',
              type: 'array',
              minRows: 3,
              maxRows: 3,
              labels: { singular: 'Kapitola', plural: 'Kapitoly' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'kicker',
                      label: 'Horný popis',
                      type: 'text',
                      required: true,
                      admin: { placeholder: 'Kapitola 01 / 03' },
                    },
                    { name: 'sideLabel', label: 'Popis vpravo', type: 'text' },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'number', label: 'Číslo', type: 'text', required: true },
                    { name: 'thaiNumeral', label: 'Thajská číslica', type: 'text' },
                    { name: 'anchor', label: 'Kotva (id)', type: 'text' },
                  ],
                },
                { name: 'title', label: 'Nadpis', type: 'text', required: true },
                { name: 'text', label: 'Text', type: 'textarea', required: true },
                {
                  name: 'layout',
                  label: 'Rozloženie',
                  type: 'select',
                  required: true,
                  defaultValue: 'bg',
                  options: [
                    { label: 'Fotka na pozadí', value: 'bg' },
                    { label: 'Text a fotka vedľa seba', value: 'split' },
                  ],
                },
                imageRef({ name: 'image', label: 'Fotka', required: true }),
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'showWeeklyCount',
                      label: 'Zobraziť počet tréningov týždenne',
                      type: 'checkbox',
                      admin: {
                        description: 'Počíta sa z rozvrhu (napr. „28 tréningov týždenne“).',
                      },
                    },
                    {
                      name: 'showTrainers',
                      label: 'Zobraziť zoznam trénerov',
                      type: 'checkbox',
                    },
                  ],
                },
                {
                  name: 'links',
                  label: 'Odkazy',
                  type: 'array',
                  labels: { singular: 'Odkaz', plural: 'Odkazy' },
                  admin: { description: 'Odkaz bez URL sa nezobrazí.' },
                  fields: linkFields({ withSiteLink: true }),
                },
              ],
            },
          ],
        },
        {
          label: 'Zo zápasov',
          name: 'sheet',
          fields: [
            ...sectionHead(),
            link({ name: 'link', label: 'Odkaz' }),
            {
              name: 'frames',
              label: 'Políčka kontaktného hárku',
              type: 'array',
              maxRows: 18,
              labels: { singular: 'Políčko', plural: 'Políčka' },
              fields: [
                imageRef({ name: 'photo', label: 'Fotka', required: true }),
                {
                  type: 'row',
                  fields: [
                    { name: 'event', label: 'Podujatie', type: 'text', required: true },
                    { name: 'date', label: 'Dátum', type: 'text', required: true },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'circled',
                      label: 'Zakrúžkované',
                      type: 'checkbox',
                    },
                    {
                      name: 'tickLabel',
                      label: 'Poznámka pri krúžku',
                      type: 'text',
                      admin: { placeholder: '✓ foto večera' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Zápasníci',
          name: 'lineup',
          fields: sectionHead(),
        },
        {
          label: 'Časová os',
          name: 'timeline',
          fields: sectionHead({ text: false }),
        },
        {
          label: 'Kde nás nájdete',
          name: 'find',
          fields: [
            ...sectionHead({ text: false }),
            { name: 'subtitle', label: 'Podnadpis', type: 'text' },
            buttonLabel('ctaLabel', 'Tlačidlo prvý tréning'),
            buttonLabel('navigateLabel', 'Tlačidlo navigovať'),
          ],
        },
        { label: 'SEO', fields: [seo()] },
      ],
    },
  ],
})
