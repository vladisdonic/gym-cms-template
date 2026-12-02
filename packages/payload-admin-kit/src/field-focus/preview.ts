/**
 * Časť „klik v náhľade otvorí pole“ pre web (`@gym-cms/admin-kit/preview`): skript
 * v náhľade a atribúty `data-field`. Bez `@payloadcms/ui`, aby web neťahal kód adminu.
 */
export { FieldFocusPreview, type FieldFocusPreviewProps } from './FieldFocusPreview'
export {
  FIELD_ATTR,
  FIELD_DOC_ATTR,
  type FieldAttrs,
  type FieldDoc,
  fieldAttrs,
  fieldDocKey,
  isFieldPath,
} from './protocol'
