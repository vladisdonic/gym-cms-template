import { kitRecord } from '@gym-cms/admin-kit'

import { hrefField } from '@/fields/link'
import { ADMIN } from '@/lib/copy'

import { buttonLabel, contentGlobal } from './shared'

/** Mini náhľad webu vedľa polí; `ui` pole sa neukladá, schéma bez zmeny. */
const sitePreview = (part: 'header' | 'footer') =>
  kitRecord.preview({
    name: `${part}Preview`,
    path: '/components/admin/SitePreview#SitePreview',
    clientProps: { part },
  })

export const Site = contentGlobal({
  slug: 'site',
  label: 'Nastavenia webu',
  description: 'Kontakt, adresa, sociálne siete a texty pätičky — platí pre celý web.',
  group: ADMIN.groups.settings,
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Klub a kontakt',
          fields: [
            { name: 'legalName', label: 'Názov združenia', type: 'text', required: true },
            {
              type: 'row',
              fields: [
                { name: 'ico', label: 'IČO', type: 'text', required: true },
                { name: 'dic', label: 'DIČ', type: 'text', required: true },
              ],
            },
            {
              name: 'address',
              label: 'Adresa',
              type: 'group',
              fields: [
                { name: 'building', label: 'Budova', type: 'text' },
                {
                  type: 'row',
                  fields: [
                    { name: 'street', label: 'Ulica a číslo', type: 'text', required: true },
                    { name: 'zip', label: 'PSČ', type: 'text', required: true },
                    { name: 'city', label: 'Mesto', type: 'text', required: true },
                  ],
                },
              ],
            },
            {
              name: 'phone',
              label: 'Telefón',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'display',
                      label: 'Zobrazený',
                      type: 'text',
                      required: true,
                      admin: { placeholder: '+421 900 000 000' },
                    },
                    {
                      name: 'tel',
                      label: 'Na vytočenie',
                      type: 'text',
                      required: true,
                      admin: { placeholder: '+421 900 000 000' },
                      validate: (value: unknown) =>
                        (typeof value === 'string' && /^\+?\d{6,15}$/.test(value)) ||
                        'Len číslice, voliteľne s „+“ na začiatku.',
                    },
                  ],
                },
              ],
            },
            { name: 'email', label: 'E-mail', type: 'email', required: true },
            {
              name: 'mapsUrl',
              label: 'Odkaz na Mapy Google',
              type: 'text',
              admin: { description: 'Tlačidlo „Otvoriť v Mapách“.' },
            },
            {
              name: 'geo',
              label: 'Súradnice (pre vyhľadávače)',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'lat', label: 'Zemepisná šírka', type: 'number' },
                    { name: 'lng', label: 'Zemepisná dĺžka', type: 'number' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Siete a odkazy',
          fields: [
            sitePreview('footer'),
            {
              name: 'social',
              label: 'Sociálne siete',
              type: 'group',
              admin: { description: 'Prázdna URL = odkaz sa na webe nezobrazí.' },
              fields: [
                hrefField('instagram', 'Instagram'),
                hrefField('facebook', 'Facebook'),
                hrefField('youtube', 'YouTube'),
              ],
            },
            {
              name: 'instagramHandle',
              label: 'Instagram — meno účtu',
              type: 'text',
              admin: { placeholder: '@yourgym' },
            },
            {
              name: 'links',
              label: 'Odkazy',
              type: 'group',
              admin: { description: 'Prázdna URL = odkaz sa nezobrazí (pätička, kapitola 03).' },
              fields: [hrefField('kempy', 'Muay Thai kempy'), hrefField('dane', '2 % z daní')],
            },
          ],
        },
        {
          label: 'Navigácia a pätička',
          fields: [
            sitePreview('header'),
            buttonLabel('navCtaLabel', 'Tlačidlo v navigácii'),
            {
              name: 'footer',
              label: 'Pätička',
              type: 'group',
              fields: [
                { name: 'copyright', label: 'Copyright', type: 'text', required: true },
                {
                  name: 'supportLinkLabel',
                  label: 'Odkaz na poďakovanie mestu',
                  type: 'text',
                  required: true,
                },
              ],
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            {
              name: 'seo',
              label: 'Predvolené SEO',
              type: 'group',
              fields: [
                {
                  name: 'defaultTitle',
                  label: 'Titulok úvodnej stránky',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'titleTemplate',
                  label: 'Šablóna titulku podstránok',
                  type: 'text',
                  required: true,
                  admin: { description: '„%s“ sa nahradí názvom stránky.' },
                },
                { name: 'description', label: 'Popis pre vyhľadávače', type: 'textarea' },
                {
                  name: 'ogImage',
                  label: 'Obrázok pri zdieľaní',
                  type: 'upload',
                  relationTo: 'media',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
})
