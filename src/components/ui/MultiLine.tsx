import React from 'react'

/** Text z `multilineText` poľa: nový riadok = `<br>` (napr. „Ulica 1,\nMesto“). */
export function MultiLine({ text }: { text: string | null | undefined }) {
  if (!text) return null
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  return lines.map((line, i) => (
    <React.Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </React.Fragment>
  ))
}
