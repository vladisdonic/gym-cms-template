// Lighthouse CI: produkčný build (`pnpm build`) → `next start` na porte 3083.
// Mobil je predvolený profil Lighthouse (Moto G Power, 4× CPU, pomalé 4G);
// `pnpm lhci:desktop` zmeria desktop. `LH_BASE_URL=https://… pnpm lhci` zmeria nasadený web
// (Vercel preview/produkcia, HTTP/2) bez lokálneho servera; meraný článok viď `ARTICLE` nižšie.
// Výsledky v .lighthouseci/ (gitignored).
// Premenné sú `LH_*`, nie `LHCI_*` — tie lhci číta ako vlastné voľby (`LHCI_PRESET` = assert preset).
// Pozor: build pre lokálne meranie s `NEXT_PUBLIC_SITE_URL=http://localhost:3083`, inak URL médií
// mieria na dev server.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- lhci načíta config ako CommonJS
const { execFileSync } = require('node:child_process')

const PORT = process.env.LH_PORT ?? '3083'
const REMOTE = process.env.LH_BASE_URL?.replace(/\/+$/, '')
const BASE = REMOTE ?? `http://localhost:${PORT}`
const desktop = process.env.LH_PRESET === 'desktop'

// Článok: `LH_ARTICLE=/blog/<slug>`. Lokálne predvolene článok zo seedu; na nasadenom webe ho
// klub v CMS môže zmazať alebo premenovať (404 = Lighthouse padne) → prvý článok z `/blog`.
// lhci číta config synchrónne, preto fetch v podprocese. Bez sledovania presmerovaní: chránený
// preview presmeruje na prihlásenie Vercelu a Lighthouse by meral prihlasovaciu stránku.
function firstArticle(base) {
  const script = `fetch(${JSON.stringify(`${base}/blog`)}, { redirect: 'manual' }).then(async (r) => {
    if (r.status !== 200) {
      const to = r.headers.get('location')
      throw new Error('GET /blog → ' + r.status + (to ? ' → ' + to + ' (chránený preview?)' : ''))
    }
    const m = (await r.text()).match(/href="(\\/blog\\/[^"/?#]+)"/)
    if (!m) throw new Error('na /blog nie je žiadny článok')
    process.stdout.write(m[1])
  })`
  return execFileSync(process.execPath, ['-e', script], { encoding: 'utf8', timeout: 30000 })
}
const ARTICLE = (
  process.env.LH_ARTICLE ??
  (REMOTE ? firstArticle(REMOTE) : '/blog/zapasovy-vecer-od-satne-az-po-ring')
).replace(/^\/*/, '/')
// autorun načíta config v každom kroku (collect, assert, upload) — článok sa zistí raz.
process.env.LH_ARTICLE = ARTICLE

/** @type {import('@lhci/cli').LighthouseCiConfig} */
module.exports = {
  ci: {
    collect: {
      ...(REMOTE
        ? {}
        : {
            startServerCommand: `pnpm start -p ${PORT}`,
            startServerReadyPattern: 'Ready in',
            startServerReadyTimeout: 60000,
          }),
      url: ['/', '/treningy', '/prvy-trening', '/blog', ARTICLE].map((path) => BASE + path),
      numberOfRuns: 3,
      settings: {
        ...(desktop ? { preset: 'desktop' } : {}),
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        // `--headless=new`: starý headless režim Chrome už neexistuje.
        chromeFlags: '--headless=new --no-sandbox',
      },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9, aggregationMethod: 'median-run' }],
        'categories:accessibility': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: `.lighthouseci/${desktop ? 'desktop' : 'mobile'}`,
    },
  },
}
