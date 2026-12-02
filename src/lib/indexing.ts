/**
 * Indexovanie vyhľadávačmi. Web sa indexuje len pri `SITE_INDEXABLE=1` (alebo `true`) — na
 * ostrej doméne example.com. Inde (gym-starter.vercel.app, preview, lokálne) dostane každá
 * odpoveď `X-Robots-Tag: noindex` a každá stránka `<meta name="robots" content="noindex">`,
 * aby sa nezaindexovali zástupné texty ani duplicita so starým webom.
 *
 * Hodnota sa číta pri builde (statické stránky, hlavičky z `next.config.ts`) → zmena na Verceli
 * vyžaduje redeploy. Importuje ho `next.config.ts` → bez aliasov `@/` a bez závislostí.
 */

export const isIndexable = (): boolean =>
  /^(1|true)$/i.test(process.env.SITE_INDEXABLE?.trim() ?? '')

/** Hodnota `X-Robots-Tag` a `<meta name="robots">` mimo ostrej domény. */
export const NOINDEX = 'noindex, nofollow'

/**
 * Admin, API (súbory médií pri lokálnom úložisku) a náhľad konceptov sa neindexujú nikdy.
 * Admin a náhľad preto nie sú v `Disallow` (robots.ts) — crawler musí hlavičku vidieť;
 * `Disallow` bráni len prehľadávaniu, nie zaindexovaniu adresy z cudzieho odkazu.
 */
export const PRIVATE_PATHS = ['/admin/:path*', '/api/:path*', '/next/:path*'] as const

const noindex = (source: string) => ({
  source,
  headers: [{ key: 'X-Robots-Tag', value: NOINDEX }],
})

/** Hlavičky pre `next.config.ts` `headers()`: mimo ostrej domény `noindex` na všetko. */
export const indexingHeaders = () =>
  isIndexable() ? PRIVATE_PATHS.map(noindex) : [noindex('/:path*')]
