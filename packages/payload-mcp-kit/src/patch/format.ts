import type { OpResult } from './ops'

/** Strop dĺžky hodnoty „po“ v odpovedi. Hodnota „pred“ sa neskracuje (spec 4.2 a 6). */
export const AFTER_MAX = 1_500

const json = (value: unknown): string => JSON.stringify(value ?? null)

/** Nová hodnota: AI ju poslala, stačí skrátená. */
const after = (value: unknown): string => {
  const text = json(value)
  return text.length > AFTER_MAX
    ? `${text.slice(0, AFTER_MAX)}… (skrátené; celé cez read_rich_text alebo find)`
    : text
}

/**
 * Riadok odpovede patch_fields pre jednu operáciu. Hodnota pred zmenou (pri remove celá
 * odstránená hodnota) ide vždy celá ako platný JSON, aby sa zmena dala vrátiť ďalším volaním.
 */
export const describeResult = (r: OpResult, i: number): string => {
  const head = `${i + 1}. ${r.op} \`${r.path}\``
  if (r.op === 'insert') return `${head} → index ${r.index}, id \`${r.id}\`: ${after(r.after)}`
  if (r.op === 'move') return `${head}: index ${String(r.before)} → ${String(r.after)}`
  if (r.op === 'remove') {
    return `${head} — odstránené (vrátiš cez insert s touto hodnotou): ${json(r.before)}`
  }
  return `${head}: ${json(r.before)} → ${after(r.after)}`
}
