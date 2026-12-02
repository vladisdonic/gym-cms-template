import { kitField } from '@gym-cms/admin-kit'

import { hrefField } from '@/fields/link'
import { imageRef } from '@/fields/imageRef'
import { ADMIN } from '@/lib/copy'

import { buttonLabel, contentGlobal, sectionHead, textList } from './shared'

/** Sekcia 05 na úvodnej stránke. */
export const ClubRules = contentGlobal({
  slug: 'club-rules',
  label: 'Klubový poriadok',
  group: ADMIN.groups.aboutClub,
  description: 'Sekcia „Klubový poriadok“ na úvodnej stránke.',
  fields: [
    ...sectionHead({ text: false }),
    imageRef({
      name: 'image',
      label: 'Fotka',
      required: true,
      description: 'Popiska sa zobrazí pod fotkou.',
    }),
    textList('rules', 'Pravidlá', { min: 1, max: 12 }),
  ],
})

/** Plagát Klubový Muay Thai Turnaj (bez dátumu a času). */
export const Tournament = contentGlobal({
  slug: 'tournament',
  label: 'Turnaj',
  group: ADMIN.groups.events,
  description: 'Plagát Klubový Muay Thai Turnaj na úvodnej stránke.',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'kickerLeft', label: 'Horný text vľavo', type: 'text' },
        { name: 'kickerRight', label: 'Horný text vpravo', type: 'text' },
      ],
    },
    {
      name: 'title',
      label: 'Titulok',
      type: 'group',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'line1', label: '1. riadok', type: 'text', required: true },
            { name: 'accent', label: '2. riadok (červený)', type: 'text', required: true },
            { name: 'line3', label: '3. riadok', type: 'text', required: true },
          ],
        },
      ],
    },
    { name: 'subtitle', label: 'Podtitulok', type: 'text' },
    imageRef({ name: 'image', label: 'Fotka', required: true }),
    {
      name: 'stats',
      label: 'Údaje',
      type: 'array',
      minRows: 3,
      maxRows: 3,
      labels: { singular: 'Údaj', plural: 'Údaje' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'value', label: 'Hodnota', type: 'text', required: true },
            { name: 'label', label: 'Popis', type: 'text', required: true },
            { name: 'accent', label: 'Červená hodnota', type: 'checkbox' },
          ],
        },
      ],
    },
    { name: 'stubText', label: 'Text na ústrižku', type: 'text' },
    {
      type: 'row',
      fields: [
        { name: 'formLabel', label: 'Text odkazu na formulár', type: 'text', required: true },
        hrefField('formUrl', 'URL formulára na prihlásenie zápasníka', {
          description: 'Prázdne = odkaz sa nezobrazí.',
        }),
      ],
    },
  ],
})

const QUIZ_RESULTS = [
  { name: 'deti', label: 'Deti' },
  { name: 'juniori', label: 'Juniori' },
  { name: 'pokrocili', label: 'Pokročilí a zápasníci' },
  { name: 'zaciatocnici', label: 'Začiatočníci' },
] as const

/** Kvíz „Nájdi svoj tréning“. Logika výberu je v kóde (návrh), texty tu. */
export const Quiz = contentGlobal({
  slug: 'quiz',
  label: 'Kvíz',
  group: ADMIN.groups.events,
  description:
    'Texty kvízu „Nájdi svoj tréning“. Kľúče odpovedí určujú výsledok, preto sa nedajú meniť.',
  fields: [
    ...sectionHead({ text: false }),
    {
      name: 'questions',
      label: 'Otázky',
      type: 'array',
      minRows: 3,
      maxRows: 3,
      labels: { singular: 'Otázka', plural: 'Otázky' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'key', label: 'Kľúč', type: 'text', required: true, admin: { readOnly: true } },
            { name: 'label', label: 'Otázka', type: 'text', required: true },
          ],
        },
        {
          name: 'options',
          label: 'Odpovede',
          type: 'array',
          minRows: 3,
          maxRows: 3,
          labels: { singular: 'Odpoveď', plural: 'Odpovede' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'key',
                  label: 'Kľúč',
                  type: 'text',
                  required: true,
                  admin: { readOnly: true },
                },
                { name: 'label', label: 'Text', type: 'text', required: true },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'hint',
      label: 'Výzva pred dokončením',
      type: 'text',
      required: true,
      admin: {
        description:
          '„{otazky}“ sa nahradí textom „tri otázky“ / „ešte dve otázky“ / „poslednú otázku“.',
      },
    },
    { name: 'resultKicker', label: 'Nadpis výsledku', type: 'text', required: true },
    {
      name: 'results',
      label: 'Výsledky',
      type: 'group',
      fields: QUIZ_RESULTS.map(({ name, label }) => ({
        name,
        label,
        type: 'group' as const,
        fields: [
          { name: 'name', label: 'Názov', type: 'text' as const, required: true },
          { name: 'desc', label: 'Popis', type: 'textarea' as const, required: true },
          {
            name: 'when',
            label: 'Kedy',
            type: 'text' as const,
            admin: { description: 'Ak sú vybrané tréningy, „kedy“ sa vypočíta z rozvrhu.' },
          },
          {
            name: 'trainings',
            label: 'Tréningy',
            type: 'relationship' as const,
            relationTo: 'trainings' as const,
            hasMany: true,
          },
        ],
      })),
    },
    {
      type: 'row',
      fields: [buttonLabel('ctaLabel', 'Tlačidlo'), buttonLabel('resetLabel', 'Začať znova')],
    },
  ],
})

/** Cenník (vstupenky) na stránke Tréningy. */
export const Pricing = contentGlobal({
  slug: 'pricing',
  label: 'Cenník',
  description: 'Vstupenky a ceny na stránke Tréningy.',
  fields: [
    ...sectionHead(),
    {
      name: 'tickets',
      label: 'Vstupenky',
      type: 'array',
      labels: { singular: 'Vstupenka', plural: 'Vstupenky' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'no', label: 'Číslo', type: 'text', admin: { placeholder: 'Vstup č. 001' } },
            { name: 'title', label: 'Názov', type: 'text', required: true },
            { name: 'price', label: 'Cena', type: 'text', required: true },
          ],
        },
        { name: 'desc', label: 'Popis', type: 'textarea' },
        {
          type: 'row',
          fields: [
            { name: 'stubLeft', label: 'Ústrižok vľavo', type: 'text' },
            { name: 'stubRight', label: 'Ústrižok vpravo', type: 'text' },
            { name: 'highlight', label: 'Zvýraznená', type: 'checkbox' },
          ],
        },
      ],
    },
  ],
})

/** Poďakovanie mestu. */
export const CitySupport = contentGlobal({
  slug: 'city-support',
  label: 'Podpora mesta',
  group: ADMIN.groups.aboutClub,
  description: 'Poďakovanie mestu na úvodnej stránke.',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'label', label: 'Horný popis', type: 'text' },
        { name: 'title', label: 'Nadpis', type: 'text', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'amount',
          label: 'Suma (€)',
          type: 'number',
          required: true,
          admin: { components: { afterInput: [kitField.unit('€')] } },
        },
        { name: 'year', label: 'Rok', type: 'number', required: true },
      ],
    },
    {
      name: 'lead',
      label: 'Začiatok vety',
      type: 'text',
      required: true,
      admin: { description: '„{suma}“ a „{rok}“ sa nahradia hodnotami vyššie.' },
    },
    { name: 'text', label: 'Text', type: 'textarea', required: true },
    { name: 'logo', label: 'Logo', type: 'upload', relationTo: 'media', required: true },
  ],
})

const routeMode = (name: string, label: string) => ({
  name,
  label,
  type: 'group' as const,
  fields: [
    { name: 'label', label: 'Názov záložky', type: 'text' as const, required: true },
    textList('steps', 'Kroky', { min: 1, max: 4 }),
  ],
})

/** Mapka „Ako sa k nám dostanete“ (SVG mapy ostáva v kóde). */
export const Directions = contentGlobal({
  slug: 'directions',
  label: 'Mapka a trasa',
  group: ADMIN.groups.aboutClub,
  description: 'Texty pri mapke „Ako sa k nám dostanete“ a kroky trasy.',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'kicker', label: 'Horný popis', type: 'text' },
        { name: 'title', label: 'Nadpis', type: 'text', required: true },
      ],
    },
    { name: 'caption', label: 'Popiska mapky', type: 'text' },
    buttonLabel('mapsButtonLabel', 'Tlačidlo Mapy'),
    {
      name: 'modes',
      label: 'Trasy',
      type: 'group',
      admin: { description: 'Trasy na mapke sú pevne v kóde, tu sa menia len texty krokov.' },
      fields: [routeMode('mhd', 'MHD'), routeMode('peso', 'Pešo'), routeMode('auto', 'Autom')],
    },
  ],
})
