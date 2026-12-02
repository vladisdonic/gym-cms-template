import type { TextareaField } from 'payload'

type MultilineTextOptions = {
  name: string
  label: string
  required?: boolean
  description?: string
}

/** Nadpis/text, kde nový riadok = zalomenie `<br>` (napr. „Zápasy, ktoré\nsa nezabúdajú.“). */
export const multilineText = ({
  name,
  label,
  required = false,
  description = 'Nový riadok (Enter) = zalomenie riadku na webe.',
}: MultilineTextOptions): TextareaField => ({
  name,
  label,
  type: 'textarea',
  required,
  admin: { description, rows: 3 },
})
