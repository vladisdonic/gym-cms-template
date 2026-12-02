/**
 * 301 presmerovania zo starého webu (príklad pre WordPress/WooCommerce) na nové route.
 * Zoznam si upravte podľa svojho starého webu alebo ho vyprázdnite — stránky bez náhrady
 * idú na najbližšiu (`/blog`, `/treningy`, `/`).
 *
 * Importuje ho `next.config.ts` → bez aliasov `@/` a bez závislostí.
 */

export type LegacyRedirect = { source: string; destination: string }

/** Zdroje bez lomky na konci; variant s lomkou (tak vyzerali URL starého webu) pridá `legacyRedirects`. */
export const LEGACY_REDIRECTS: readonly LegacyRedirect[] = [
  // Stránky s náhradou na úvodnej stránke (kotvy sekcií).
  { source: '/about', destination: '/#klub' },
  { source: '/kontakt', destination: '/#kontakt' },
  { source: '/treneri', destination: '/#treneri' },

  // Podujatia, videá z kempov a FAQ.
  { source: '/podujatia', destination: '/blog' },
  { source: '/playlists/:path*', destination: '/blog' },
  { source: '/videos/:path*', destination: '/blog' },
  { source: '/portfolio_category/:path*', destination: '/blog' },
  { source: '/faq-items/:path*', destination: '/treningy' },

  // Blog WordPressu: články /RRRR/MM/DD/slug/, archívy, kategórie, autori, RSS.
  { source: '/:year(\\d{4})/:path*', destination: '/blog' },
  { source: '/category/:path*', destination: '/blog' },
  { source: '/tag/:path*', destination: '/blog' },
  { source: '/author/:path*', destination: '/blog' },
  { source: '/page/:path*', destination: '/blog' },
  { source: '/feed/:path*', destination: '/blog' },
  { source: '/comments/feed/:path*', destination: '/blog' },

  // E-shop (WooCommerce) — nový web ho nemá.
  { source: '/shop/:path*', destination: '/' },
  { source: '/produkt/:path*', destination: '/' },
  { source: '/kategoria-produktu/:path*', destination: '/' },
  { source: '/kosik/:path*', destination: '/' },
  { source: '/kontrola-objednavky/:path*', destination: '/' },
  { source: '/my-account/:path*', destination: '/' },

  // Ukážková stránka a interné šablóny témy Avada, ktoré boli v sitemape.
  { source: '/ukazka-strany', destination: '/' },
  { source: '/fusion_tb_category/:path*', destination: '/' },
  { source: '/element_category/:path*', destination: '/' },
]

/**
 * Pre `next.config.ts` `redirects` so `skipTrailingSlashRedirect: true`:
 * 1. staré URL s lomkou aj bez nej → jeden skok 301 (`permanent: true` by dal 308),
 * 2. potom náhrada vstavaného presmerovania Next `/:path+/` → `/:path+` (308, ako predtým),
 *    ktoré by inak bežalo pred pravidlami 1 a staré URL by mali dva skoky (308 → 301).
 */
export const legacyRedirects = () => [
  ...LEGACY_REDIRECTS.flatMap(({ source, destination }) =>
    [source, `${source}/`].map((src) => ({ source: src, destination, statusCode: 301 as const })),
  ),
  { source: '/:path+/', destination: '/:path+', permanent: true },
]
