import { kitField } from '@gym-cms/admin-kit'
import { slugField, type TextFieldSingleValidation } from 'payload'

/** „Zápasový večer: od šatne až po ring“ → „zapasovy-vecer-od-satne-az-po-ring“ (SK/CZ diakritika → ASCII). */
export const toSlug = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/**
 * Unikátny slug generovaný z titulku (Payload `slugField` s vlastným slugify). `validate` sa
 * spustí pred validáciou Payloadu (napr. rezervované slugy landing stránok).
 * `urlPath` = cesta na webe pred slugom (`blog/`, `''` = koreň) → v admine prefix
 * `example.com/blog/` (doména z `brand.domain` kitu); bez neho pole prefix nemá.
 */
export const slug = (
  useAsSlug = 'title',
  position?: 'sidebar',
  validate?: TextFieldSingleValidation,
  urlPath?: string,
) =>
  slugField({
    useAsSlug,
    position,
    slugify: ({ valueToSlugify }) =>
      typeof valueToSlugify === 'string' ? toSlug(valueToSlugify) : undefined,
    overrides: (field) => {
      for (const sub of field.fields) {
        if ('name' in sub && sub.name === 'slug') {
          sub.label = 'Slug (časť URL)'
          if (urlPath !== undefined && sub.type === 'text') {
            const components = sub.admin?.components ?? {}
            sub.admin = {
              ...sub.admin,
              components: {
                ...components,
                Field: kitField.prefix({ path: urlPath, field: components.Field || undefined }),
              },
            }
          }
          if (validate && sub.type === 'text' && !sub.hasMany) {
            const base = sub.validate as TextFieldSingleValidation | undefined
            sub.validate = async (value, args) => {
              const own = await validate(value, args)
              return own === true && base ? base(value, args) : own
            }
          }
        }
        if ('name' in sub && sub.name === 'generateSlug') {
          sub.label = 'Generovať z titulku'
          sub.admin = {
            ...sub.admin,
            description: 'Keď je zapnuté, slug sa pri uložení vytvorí z titulku.',
          }
        }
      }
      return field
    },
  })
