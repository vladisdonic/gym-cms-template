import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))
const css = (f: string) =>
  readFileSync(join(root, `src/styles/${f}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

describe('type-scale', () => {
  it('škála má 9 stupňov', () => {
    const type = css('type')
    for (let i = 1; i <= 9; i++) expect(type).toContain(`--fs-${i}:`)
  })

  it('štýly nepoužívajú zoom', () => {
    for (const f of ['tokens', 'fonts', 'base', 'ui', 'type', 'motion'])
      expect(css(f), f).not.toMatch(/\bzoom\s*:/)
  })
})
