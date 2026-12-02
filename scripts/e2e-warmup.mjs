// Zahriatie `next dev` pred e2e v CI: každá route sa v dev kompiluje pri prvej požiadavke
// a na pomalom runneri to trvá dlhšie ako časový limit `page.goto`. Skript prejde všetky
// stránky zo sitemapy, ich OG/Twitter obrázky a ďalšie route, ktoré testy navštevujú.
// Použitie: node scripts/e2e-warmup.mjs http://localhost:3000

const base = (process.argv[2] || 'http://localhost:3000').replace(/\/+$/, '')
const EXTRA = ['/_styleguide', '/robots.txt', '/favicon.ico', '/neexistuje', '/admin']

async function hit(url) {
  const started = Date.now()
  try {
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(180_000) })
    const body = await res.text()
    console.log(`${res.status} ${Date.now() - started} ms ${url.replace(base, '') || '/'}`)
    return body
  } catch (error) {
    console.log(`ERR ${Date.now() - started} ms ${url}: ${error.message}`)
    return ''
  }
}

const sitemap = await hit(`${base}/sitemap.xml`)
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
  const u = new URL(m[1])
  return `${base}${u.pathname}`
})

const images = new Set()
for (const page of new Set(pages)) {
  const html = await hit(page)
  for (const m of html.matchAll(
    /<meta[^>]+(?:property|name)="(?:og:image|twitter:image)"[^>]+content="([^"]+)"/g,
  )) {
    images.add(`${base}${new URL(m[1], base).pathname}`)
  }
}
for (const img of images) await hit(img)
for (const path of EXTRA) await hit(`${base}${path}`)
