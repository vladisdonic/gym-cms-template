/**
 * Strážny test CSS kitu.
 *
 * - Farby len cez premenné: mimo tokens.css nesmie byť hex, rgb/rgbaani hsl/hsla.
 * - Pohyb podľa návrhu: žiadne `transition: all` ani `ease-in` (ease-in-out je OK).
 * - Polomery len cez tokeny `--r-*`: `*radius` mimo tokens.css bez px/rem/em.
 *
 * Od R8 nemá žiadny súbor výnimku. COLOR_EXCEPTIONS ostáva pre prípad, že by nový modul
 * dočasne potreboval natvrdo zadanú farbu; test zlyhá aj vtedy, keď je súbor vo výnimkách
 * zbytočne — zoznam sa tak nedá zabudnúť.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const STYLES = fileURLToPath(new URL('../styles', import.meta.url))

/** Jediný súbor, kde sú farby zapísané priamo. */
const TOKENS = 'tokens.css'

/** Súbory s natvrdo zadanými farbami, ktoré ešte čakajú na svoju fázu (kap. 12). */
const COLOR_EXCEPTIONS: Record<string, string> = {}

const files = readdirSync(STYLES)
  .filter((f) => f.endsWith('.css'))
  .sort()

const read = (file: string) =>
  readFileSync(join(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** Deklarácie `[vlastnosť, hodnota]` vo vnútri { }, bez selektorov a komentárov. */
const declarations = (css: string): [string, string][] =>
  [...css.matchAll(/\{([^{}]*)\}/g)].flatMap(([, body]) =>
    body
      .split(';')
      .filter((decl) => decl.includes(':'))
      .map((decl): [string, string] => [
        decl.slice(0, decl.indexOf(':')).trim(),
        decl.slice(decl.indexOf(':') + 1).trim(),
      ]),
  )

/** Hodnoty deklarácií (časť za dvojbodkou). */
const declarationValues = (css: string): string[] =>
  declarations(css)
    .map(([, value]) => value)
    .filter(Boolean)

const HEX = /#[0-9a-f]{3,8}\b/i
const FUNC = /\b(?:rgba?|hsla?)\(/i

const colorViolations = (file: string) =>
  declarationValues(read(file)).filter((value) => HEX.test(value) || FUNC.test(value))

const motionViolations = (file: string) =>
  read(file)
    .split('\n')
    .filter(
      (line) =>
        /transition(?:-property)?\s*:[^;]*\ball\b/i.test(line) || /\bease-in\b(?!-out)/i.test(line),
    )
    .map((line) => line.trim())

/** Vlastnosti polomeru: `border-radius`, `border-top-left-radius` … a premenné `--*radius*`. */
const RADIUS_PROP = /^(?:border(?:-[a-z]+)*-radius|--[\w-]*radius[\w-]*)$/
/** Rám zariadenia v živom náhľade (12/22 px) nie je stupeň škály. */
const RADIUS_EXCEPTIONS = new Set(['--kit-lp-radius'])
const LENGTH = /\d(?:px|r?em)\b/

const radiusViolations = (css: string) =>
  declarations(css)
    .filter(
      ([prop, value]) =>
        RADIUS_PROP.test(prop) && !RADIUS_EXCEPTIONS.has(prop) && LENGTH.test(value),
    )
    .map(([prop, value]) => `${prop}: ${value}`)

describe('CSS kitu — farby len cez tokeny', () => {
  it('styles/ obsahuje tokens.css a súbory vo výnimkách existujú', () => {
    expect(files).toContain(TOKENS)
    for (const file of Object.keys(COLOR_EXCEPTIONS)) expect(files).toContain(file)
  })

  it.each(files.filter((f) => f !== TOKENS && !(f in COLOR_EXCEPTIONS)))(
    '%s nemá hex, rgb() ani hsl()',
    (file) => {
      expect(colorViolations(file)).toEqual([])
    },
  )

  it.each(Object.entries(COLOR_EXCEPTIONS))(
    '%s má výnimku do %s — ak je už čistý, vyškrtni ho zo zoznamu',
    (file) => {
      expect(colorViolations(file).length).toBeGreaterThan(0)
    },
  )
})

describe('CSS kitu — pohyb', () => {
  it.each(files)('%s nemá transition: all ani ease-in', (file) => {
    expect(motionViolations(file)).toEqual([])
  })
})

describe('CSS kitu — polomery len cez tokeny', () => {
  it.each(files.filter((f) => f !== TOKENS))('%s nemá polomer v px', (file) => {
    expect(radiusViolations(read(file))).toEqual([])
  })
})

describe('strážne pravidlá samotné', () => {
  it('nájdu farbu v hodnote, nie v selektore ani komentári', () => {
    const values = declarationValues(
      '#add-row { color: var(--ink); } /* #fff */ .a { background: #FFF; border: 1px solid rgb(0 0 0 / 0.1) }',
    )
    expect(values.filter((v) => HEX.test(v) || FUNC.test(v))).toEqual([
      '#FFF',
      '1px solid rgb(0 0 0 / 0.1)',
    ])
  })

  it('polomer: skrátený aj rozpísaný zápis, 0, % a tokeny povolené, výnimka --kit-lp-radius', () => {
    expect(
      radiusViolations(
        '.a { border-radius: 8px; border-top-left-radius: 0.5rem; --kit-field-radius: 6px }' +
          '.b { border-radius: 0; border-radius: 50%; border-radius: var(--r-2) var(--r-2) 0 0 }' +
          '.c { --kit-lp-radius: 12px; padding: 8px }',
      ),
    ).toEqual(['border-radius: 8px', 'border-top-left-radius: 0.5rem', '--kit-field-radius: 6px'])
  })

  it('ease-in-out a var(--ease-in-out) sú povolené, ease-in nie', () => {
    const bad = /\bease-in\b(?!-out)/i
    expect(bad.test('transition: opacity 200ms ease-in-out')).toBe(false)
    expect(bad.test('transition: scale var(--ease-in-out)')).toBe(false)
    expect(bad.test('transition: opacity 200ms ease-in')).toBe(true)
  })
})
