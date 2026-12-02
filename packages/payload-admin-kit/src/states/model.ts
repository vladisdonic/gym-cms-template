/** Čistá logika stavov (bez Reactu a Payloadu), testovaná v `states.test.ts`. */

type Editor = { id?: number | string; name?: unknown; email?: unknown } | number | string | null

const idOf = (editor: Editor | undefined) =>
  editor && typeof editor === 'object' ? editor.id : editor

/** Dokument má otvorený niekto iný než prihlásený používateľ. */
export const isOtherEditor = (editor: Editor | undefined, userId?: number | string) => {
  const id = idOf(editor)
  return id !== undefined && id !== null && String(id) !== String(userId)
}

/** Meno toho, kto dokument upravuje: `name`, potom `email`, inak záložný text. */
export const editorName = (editor: Editor | undefined, fallback: string) => {
  if (!editor || typeof editor !== 'object') return fallback
  for (const value of [editor.name, editor.email]) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return fallback
}

/** Text kódu chyby: `{code}` (digest Next.js, inak „—“) a `{time}` (HH:MM:SS). */
export const errorCode = (template: string, digest: string | undefined, at: Date) =>
  template
    .replace('{code}', digest || '—')
    .replace(
      '{time}',
      at.toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    )

/**
 * Zrušenie publikovania dokumentu: v tom istom dokumente (kľúč kolekcia/id) prešiel
 * `hasPublishedDoc` z true na false. Prechod na iný dokument ani prvé vykreslenie sa nerátajú.
 */
export const wasUnpublished = (
  prev: { key: string; published: boolean } | undefined,
  next: { key: string; published: boolean },
): boolean => Boolean(prev && prev.key === next.key && prev.published && !next.published)

/**
 * „Späť“ po zrušení publikovania publikuje to, čo drží formulár. Ak mal dokument pred zrušením
 * neuložený koncept (`unpublishedVersionCount > 0`), formulár nesie koncept, nie publikovaný
 * stav → Späť by zverejnil obsah, ktorý tam nikto nepustil. Akcia sa ponúkne len bez konceptu.
 */
export const canUndoUnpublish = (unpublishedVersionCount: number | undefined): boolean =>
  !unpublishedVersionCount
