import { describe, expect, it, vi } from 'vitest'

import { type DocumentLike, navigate } from './navigate'

/** Minimálny document: `click()` pustí capture listener (ochrana Payloadu), potom odkaz. */
const fakeDocument = (intercept: boolean) => {
  const appended: unknown[] = []
  let removed = 0
  const doc: DocumentLike = {
    createElement: () => {
      const listeners: Array<(e: { preventDefault: () => void }) => void> = []
      return {
        href: '',
        hidden: false,
        addEventListener: (_type, listener) => listeners.push(listener),
        click() {
          // stopPropagation v capture fáze → listener na odkaze sa nespustí
          if (intercept) return
          listeners.forEach((listener) => listener({ preventDefault: () => {} }))
        },
        remove: () => {
          removed += 1
        },
      }
    },
    body: { appendChild: (node) => appended.push(node) },
  }
  return { doc, appended, removed: () => removed }
}

describe('navigate', () => {
  it('bez neuložených zmien naviguje klientsky', () => {
    const push = vi.fn()
    const { doc, appended, removed } = fakeDocument(false)
    expect(navigate('/admin/collections/posts', push, doc)).toBe(true)
    expect(push).toHaveBeenCalledWith('/admin/collections/posts')
    expect(appended).toHaveLength(1)
    expect(removed()).toBe(1)
  })

  it('keď klik zastaví ochrana Payloadu, nenaviguje (dialóg rieši Payload)', () => {
    const push = vi.fn()
    const { doc, removed } = fakeDocument(true)
    expect(navigate('/admin/collections/posts', push, doc)).toBe(false)
    expect(push).not.toHaveBeenCalled()
    expect(removed()).toBe(1)
  })
})
