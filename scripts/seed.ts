/**
 * `pnpm seed` — naplní DB ukážkovým obsahom (vymyslené texty a zástupné médiá).
 * Idempotentný: existujúce dokumenty (podľa slug / názvu súboru / mena) sa nezdvojujú
 * ani neprepisujú. `pnpm seed -- --force` prepíše obsah zo seedu (len dev!).
 */
import config from '@payload-config'
import path from 'path'
import { getPayload } from 'payload'
import { fileURLToPath } from 'url'

import { seed } from './seed/run'

const dirname = path.dirname(fileURLToPath(import.meta.url))
// payload run (minimist) zahodí flagy pred skriptom → `pnpm seed -- --force` alebo SEED_FORCE=1
const force = process.argv.includes('--force') || process.env.SEED_FORCE === '1'

const payload = await getPayload({ config })
try {
  const report = await seed(payload, {
    assetsDir: path.resolve(dirname, './seed/assets'),
    force,
    log: (message) => payload.logger.info(`seed: ${message}`),
  })
  for (const [key, { created, updated, skipped }] of Object.entries(report)) {
    payload.logger.info(
      `seed: ${key} — nové ${created}, prepísané ${updated}, bez zmeny ${skipped}`,
    )
  }
  payload.logger.info(force ? 'seed: hotovo (--force)' : 'seed: hotovo')
} catch (err) {
  payload.logger.error({ err }, 'seed zlyhal')
  process.exitCode = 1
} finally {
  await payload.destroy()
}
// `payload run` po skončení skriptu ukončí proces s kódom 0 → chybu treba poslať explicitne,
// inak by preview build na Verceli pokračoval nad neúplnou databázou.
if (process.exitCode) process.exit(process.exitCode)
