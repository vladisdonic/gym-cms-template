import React from 'react'

/** Hlavička kroku `.book-q`: „01 — Kto ide trénovať?“ (číslo červené). */
export function StepHead({
  n,
  id,
  children,
}: {
  n: string
  id: string
  children: React.ReactNode
}) {
  return (
    <p className="m" id={id}>
      <span className="red">{n}</span> — {children}
    </p>
  )
}
