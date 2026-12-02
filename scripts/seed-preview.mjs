// Vercel build: na preview deployoch naplní databázu (Neon branch `preview`) obsahom zo seedu,
// aby build nikdy nebežal nad prázdnou DB. Seed je idempotentný — existujúci obsah nemení.
// Na produkcii sa nespúšťa: vrátil by späť obsah, ktorý klub v CMS zmaže .
import { spawnSync } from 'node:child_process'

if (process.env.VERCEL_ENV !== 'preview') {
  console.log(`seed-preview: VERCEL_ENV=${process.env.VERCEL_ENV ?? '(nenastavené)'} → preskakujem`)
  process.exit(0)
}

console.log('seed-preview: preview deploy → npm run seed')
const res = spawnSync('npm', ['run', 'seed'], { stdio: 'inherit', env: process.env })
process.exit(res.status ?? 1)
