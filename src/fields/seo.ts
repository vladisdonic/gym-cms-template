import { kitField } from '@gym-cms/admin-kit'
import type { GroupField } from 'payload'

/**
 * Metadáta stránky. Prázdne = predvolené z Nastavenia webu. `sidebar` = v paneli
 * dokumentu (záložka SEO, admin kit `panel.seo`); pozícia je len `admin`, schéma rovnaká.
 */
export const seo = ({ sidebar = false }: { sidebar?: boolean } = {}): GroupField => ({
  name: 'seo',
  label: 'SEO',
  type: 'group',
  admin: {
    description: 'Prázdne polia = predvolené hodnoty z Nastavenia webu → SEO.',
    ...(sidebar ? { position: 'sidebar' as const } : {}),
  },
  fields: [
    {
      name: 'title',
      label: 'Titulok stránky',
      type: 'text',
      // Odporúčaná dĺžka pre výsledky vyhľadávania (počítadlo, nie validácia)
      admin: { components: { afterInput: [kitField.counter({ min: 30, max: 60 })] } },
    },
    {
      name: 'description',
      label: 'Popis pre vyhľadávače',
      type: 'textarea',
      admin: { components: { afterInput: [kitField.counter({ min: 120, max: 160 })] } },
    },
    { name: 'ogImage', label: 'Obrázok pri zdieľaní', type: 'upload', relationTo: 'media' },
  ],
})
