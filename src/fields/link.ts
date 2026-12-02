import type { Field, GroupField, TextField } from 'payload'

/** Interný `/…`, kotva `#…` alebo `/#…`, externý `https://…`, `tel:`, `mailto:`. Prázdne = odkaz sa nezobrazí. */
export const isValidHref = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  value === '' ||
  (typeof value === 'string' && /^(\/|#|https?:\/\/|tel:|mailto:)\S*$/.test(value.trim()))

export const hrefField = (
  name = 'href',
  label = 'URL',
  {
    description = 'Napr. /treningy, /#mapa alebo https://… Prázdne = odkaz sa nezobrazí.',
    width,
  }: { description?: string; width?: string } = {},
): TextField => ({
  name,
  label,
  type: 'text',
  admin: { description, width },
  validate: (value: unknown) =>
    isValidHref(value) || 'Začni „/“, „#“, „https://“, „tel:“ alebo „mailto:“.',
})

/** Odkazy z Nastavenia webu: ak je vybraný, URL sa berie odtiaľ. */
export const SITE_LINKS = [
  { label: 'Muay Thai kempy (Nastavenia webu)', value: 'kempy' },
  { label: '2 % z daní (Nastavenia webu)', value: 'dane' },
  { label: 'Facebook (Nastavenia webu)', value: 'facebook' },
  { label: 'Instagram (Nastavenia webu)', value: 'instagram' },
] as const

export type SiteLinkKey = (typeof SITE_LINKS)[number]['value']

/**
 * Landing stránka z kolekcie Stránky: ak je vybraná, URL sa berie z jej slugu. Bez
 * `filterOptions` na stav: Payload ich overuje aj pri uložení, takže po zrušení publikovania
 * stránky by sa nedal uložiť dokument, ktorý na ňu odkazuje. Koncept na webe skryje `pageHref`.
 */
const pageField: Field = {
  name: 'page',
  label: 'Stránka',
  type: 'relationship',
  relationTo: 'pages',
  admin: {
    description:
      'Ak je vybraná Stránka, URL sa ignoruje. Kým stránka nie je publikovaná, odkaz sa na webe nezobrazí.',
  },
}

/**
 * Polia `{ label, href, page }`; s `withSiteLink` aj výber URL z Nastavenia webu (kapitola 03:
 * kempy, 2 %). Poradie URL: Nastavenia webu > Stránka > URL (`resolveHref`).
 */
export const linkFields = ({ withSiteLink = false }: { withSiteLink?: boolean } = {}): Field[] => [
  {
    type: 'row',
    fields: [
      {
        name: 'label',
        label: 'Text odkazu',
        type: 'text',
        required: true,
        admin: { width: '50%' },
      },
      hrefField('href', 'URL', { width: '50%' }),
    ],
  },
  pageField,
  ...(withSiteLink
    ? ([
        {
          name: 'siteLink',
          label: 'URL z Nastavenia webu',
          type: 'select',
          options: [...SITE_LINKS],
          admin: {
            description:
              'Ak je vybrané, URL sa berie z Nastavenia webu (pole URL vyššie sa ignoruje). Kým je tam prázdne, odkaz sa nezobrazí.',
          },
        },
      ] satisfies Field[])
    : []),
]

/** `{ label, href }` ako skupina. */
export const link = ({
  name = 'link',
  label = 'Odkaz',
  withSiteLink,
}: { name?: string; label?: string; withSiteLink?: boolean } = {}): GroupField => ({
  name,
  label,
  type: 'group',
  fields: linkFields({ withSiteLink }),
})
