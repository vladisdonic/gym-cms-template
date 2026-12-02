/**
 * Favicon z loga Gym Starter: biely bojovník z `public/logo.png` na `--ink`.
 *
 * Spustenie: node scripts/favicon.ts        (Node ≥ 24 spúšťa TS priamo; len sharp, bez závislostí)
 *
 * Výstup (Next.js file conventions, platia pre celý web aj admin):
 * - src/app/favicon.ico  — 16, 32, 48 px (PNG v ICO), pre `/favicon.ico`
 * - src/app/icon.png     — 512 px, `<link rel="icon">`
 * - src/app/apple-icon.png — 180 px, `<link rel="apple-touch-icon">`
 *
 * Bojovník sa z loga vyberie ako súvislá oblasť bielych pixelov okolo bodu v jeho trupe
 * (od „T“ v GIANT aj „G“ v GYM je oddelený medzerou), takže písmená a linky v ňom nie sú.
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const LOGO = join(ROOT, 'public/logo.png')
const APP = join(ROOT, 'src/app')
const INK = '#0c0c0b' // --ink (src/styles/tokens.css)
const SEED = { x: 236, y: 67 } // bod v trupe bojovníka (logo 468 × 160)
/** Výška bojovníka voči strane štvorca. */
const FILL = 0.84

async function fighter(): Promise<{ png: Buffer; width: number; height: number }> {
  const { data, info } = await sharp(LOGO).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  const white = (x: number, y: number) => {
    const i = (y * W + x) * 4
    return data[i + 3] > 60 && data[i] > 150 && data[i + 1] > 150 && data[i + 2] > 150
  }
  if (!white(SEED.x, SEED.y)) throw new Error('Bod SEED nie je v bojovníkovi — zmenilo sa logo?')

  const inside = new Uint8Array(W * H)
  const stack = [[SEED.x, SEED.y]]
  const box = { x0: W, y0: H, x1: 0, y1: 0 }
  while (stack.length) {
    const [x, y] = stack.pop()!
    if (x < 0 || y < 0 || x >= W || y >= H || inside[y * W + x] || !white(x, y)) continue
    inside[y * W + x] = 1
    box.x0 = Math.min(box.x0, x)
    box.y0 = Math.min(box.y0, y)
    box.x1 = Math.max(box.x1, x)
    box.y1 = Math.max(box.y1, y)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ])
      stack.push([x + dx, y + dy])
  }

  // Oblasť + 1 px okraj (vyhladené hrany), všetko biele s pôvodnou priehľadnosťou.
  const pad = 2
  const w = box.x1 - box.x0 + 1 + 2 * pad
  const h = box.y1 - box.y0 + 1 + 2 * pad
  const out = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = box.x0 - pad + x
      const sy = box.y0 - pad + y
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue
      let near = false
      for (let dy = -1; dy <= 1 && !near; dy++)
        for (let dx = -1; dx <= 1 && !near; dx++) near = inside[(sy + dy) * W + sx + dx] === 1
      const i = (sy * W + sx) * 4
      const red = data[i] > 150 && data[i + 1] < 120
      if (!near || red) continue
      const o = (y * w + x) * 4
      out[o] = out[o + 1] = out[o + 2] = 255
      out[o + 3] = data[i + 3]
    }
  }
  const png = await sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer()
  return { png, width: w, height: h }
}

async function icon(size: number, f: Awaited<ReturnType<typeof fighter>>): Promise<Buffer> {
  const height = Math.round(size * FILL)
  const width = Math.round((f.width / f.height) * height)
  const resized = await sharp(f.png)
    .resize({ width, height, kernel: 'lanczos3' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  // Logo má len 160 px výšky: pri zväčšení je hrana rozmazaná → strmšia krivka alfa kanála.
  const k = height / f.height > 1.5 ? 3 : 1
  const px = resized.data
  for (let i = 3; i < px.length; i += 4) px[i] = Math.max(0, Math.min(255, (px[i] - 128) * k + 128))
  const art = await sharp(px, { raw: resized.info }).png().toBuffer()
  return sharp({ create: { width: size, height: size, channels: 4, background: INK } })
    .composite([
      { input: art, left: Math.round((size - width) / 2), top: Math.round((size - height) / 2) },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer()
}

/** ICO s PNG obrázkami (podporujú všetky súčasné prehliadače). */
function ico(images: Array<{ size: number; png: Buffer }>): Buffer {
  const header = Buffer.alloc(6 + 16 * images.length)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2) // typ: ikona
  header.writeUInt16LE(images.length, 4)
  let offset = header.length
  images.forEach(({ size, png }, i) => {
    const e = 6 + 16 * i
    header.writeUInt8(size >= 256 ? 0 : size, e)
    header.writeUInt8(size >= 256 ? 0 : size, e + 1)
    header.writeUInt16LE(1, e + 4) // roviny
    header.writeUInt16LE(32, e + 6) // bitov na pixel
    header.writeUInt32LE(png.length, e + 8)
    header.writeUInt32LE(offset, e + 12)
    offset += png.length
  })
  return Buffer.concat([header, ...images.map((x) => x.png)])
}

const f = await fighter()
const sizes = [16, 32, 48]
writeFileSync(
  join(APP, 'favicon.ico'),
  ico(await Promise.all(sizes.map(async (size) => ({ size, png: await icon(size, f) })))),
)
writeFileSync(join(APP, 'icon.png'), await icon(512, f))
writeFileSync(join(APP, 'apple-icon.png'), await icon(180, f))
console.log('favicon.ico (16, 32, 48), icon.png (512), apple-icon.png (180) → src/app/')
