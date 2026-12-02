import type { UIField } from 'payload'

/** Pomocníci pre záznamy (globaly). */
export const kitRecord = {
  /**
   * `ui` pole s mini náhľadom webu vedľa ostatných polí (record.css ho postaví do pravého
   * stĺpca). Neukladá sa, schéma ani typy sa nemenia. `path` = klientsky komponent projektu,
   * ktorý obsah obalí do `RecordPreview` z `@gym-cms/admin-kit/client`.
   */
  preview: ({
    name = 'kitPreview',
    path,
    clientProps,
  }: {
    name?: string
    path: string
    clientProps?: Record<string, unknown>
  }): UIField => ({
    name,
    type: 'ui',
    admin: {
      components: { Field: clientProps ? { path, clientProps } : path },
      disableListColumn: true,
    },
  }),
}
