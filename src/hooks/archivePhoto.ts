import fs from 'fs/promises'
import type { CollectionBeforeOperationHook } from 'payload'
import sharp from 'sharp'

/**
 * Archívny tón: čiernobielo + jemná S-krivka + zdvihnuté čierne, ako fotky v návrhu.
 * Parametre krivky: `contrast` = sila S-krivky v strede, `black`/`white` = výstupný rozsah (0–255).
 */
export const ARCHIVE_TONE = { contrast: 0.32, black: 20, white: 246 } as const

/**
 * Najdlhšia strana upraveného originálu (px). Web ukazuje veľkosti do 1920 px; originál ide
 * ako fallback a OG obrázok článku — 12–24 Mpx fotka z mobilu by mala 4–8 MB (LinkedIn berie
 * max. 5 MB, WhatsApp veľký náhľad nenačíta). Čiernobiely originál je aj tak odvodený súbor.
 */
export const ARCHIVE_MAX_EDGE = 2560

const TONEABLE = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])

/** LUT 0–255: S-krivka `x − k·sin(2πx)/2π` a zdvihnuté čierne. */
export const archiveToneLut = ({ contrast, black, white } = ARCHIVE_TONE): Uint8Array => {
  const lut = new Uint8Array(256)
  for (let i = 0; i < 256; i++) {
    const x = i / 255
    const s = x - (contrast * Math.sin(2 * Math.PI * x)) / (2 * Math.PI)
    lut[i] = Math.round(black + Math.min(1, Math.max(0, s)) * (white - black))
  }
  return lut
}

/**
 * Vráti obrázok v archívnom tóne v rovnakom formáte, najviac `ARCHIVE_MAX_EDGE` px na dlhšej
 * strane; nepodporovaný formát vráti bez zmeny.
 */
export const applyArchiveTone = async (input: Buffer, mimetype: string): Promise<Buffer> => {
  if (!TONEABLE.has(mimetype)) return input
  const { data, info } = await sharp(input)
    .rotate() // EXIF orientácia, výstup je už bez EXIF
    .resize({
      width: ARCHIVE_MAX_EDGE,
      height: ARCHIVE_MAX_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const lut = archiveToneLut()
  const { channels } = info
  const hasAlpha = channels === 2 || channels === 4
  for (let i = 0; i < data.length; i++) {
    if (hasAlpha && i % channels === channels - 1) continue
    data[i] = lut[data[i]]
  }

  const out = sharp(data, { raw: { width: info.width, height: info.height, channels } })
  switch (mimetype) {
    case 'image/png':
      return out.png().toBuffer()
    case 'image/webp':
      return out.webp({ quality: 90 }).toBuffer()
    case 'image/avif':
      return out.avif({ quality: 70 }).toBuffer()
    default:
      // Bez mozjpeg: ~10× rýchlejšie za ~25 % väčší súbor; pri strope ARCHIVE_MAX_EDGE je
      // originál aj tak ~1 MB.
      return out.jpeg({ quality: 90 }).toBuffer()
  }
}

/**
 * beforeOperation na `media`: upraví nahraný súbor ešte pred tým, ako Payload vygeneruje veľkosti.
 *
 * `clientUploads` : pri priamom uploade do R2 Payload stiahne originál do dočasného
 * súboru (`tempFilePath`, `data` je prázdny buffer) a súbor má `clientUploadContext`, takže storage
 * adapter originál znovu nenahrá. Upravené bajty preto zapíšeme do `tempFilePath` (rovnako ako
 * Payload pri orezaní) a `clientUploadContext` zmažeme → adapter nahrá upravený originál aj veľkosti.
 */
export const archivePhoto: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== 'create' && operation !== 'update') return args
  const file = req.file
  if (!file || !TONEABLE.has(file.mimetype)) return args
  const data = (args as { data?: { archiveTone?: boolean | null } }).data
  if (data?.archiveTone === false) return args

  const input = file.tempFilePath ? await fs.readFile(file.tempFilePath) : file.data
  if (!input?.length) return args

  const output = await applyArchiveTone(input, file.mimetype)
  if (file.tempFilePath) {
    await fs.writeFile(file.tempFilePath, output)
  } else {
    file.data = output
  }
  file.size = output.length
  delete (file as { clientUploadContext?: unknown }).clientUploadContext
  return args
}
