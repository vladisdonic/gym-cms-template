import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

import { indexingHeaders } from './src/lib/indexing'
import { legacyRedirects } from './src/lib/redirects'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Admin kit je workspace balíček s TS zdrojom.
  transpilePackages: ['@gym-cms/admin-kit', '@gym-cms/mcp'],
  // Obrázky sú vopred zmenšené (Payload imageSizes → R2), bez optimalizácie na Verceli.
  images: {
    unoptimized: true,
  },
  // 404 pre neznáme URL s plným HTML zo servera (`src/app/global-not-found.tsx`, SEO).
  experimental: {
    globalNotFound: true,
  },
  // 301 zo starého webu example.com. Vstavané odstránenie
  // lomky na konci je vypnuté a nahradené rovnakým pravidlom na konci `legacyRedirects()`,
  // aby staré URL (s lomkou) mali jeden skok 301 namiesto 308 → 301.
  skipTrailingSlashRedirect: true,
  redirects: async () => legacyRedirects(),
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

const config = withPayload(nextConfig, { devBundleServerPackages: false })

// Výkon: withPayload posiela `Critical-CH: Sec-CH-Prefers-Color-Scheme` na všetky route
// (téma adminu). Chrome kvôli nej pri prvej návšteve zopakuje požiadavku na dokument (interný
// 307) — na mobile v Lighthouse +600 ms k FCP/LCP. Frontend client hint nepotrebuje → len /admin.
// SEO: mimo ostrej domény (bez `SITE_INDEXABLE=1`) `X-Robots-Tag: noindex` na všetky odpovede.
const payloadHeaders = config.headers
config.headers = async () => [
  ...((await payloadHeaders?.()) ?? []).map((rule) =>
    rule.source === '/:path*' && rule.headers.some((h) => h.key === 'Critical-CH')
      ? { ...rule, source: '/admin/:path*' }
      : rule,
  ),
  // Písma z public/fonts (Caslon, fonts.css) sa nemenia → dlhá cache; pri výmene súboru zmeniť
  // aj jeho názov. Vercel inak dáva súborom z public `max-age=0, must-revalidate`.
  {
    source: '/fonts/:path*',
    headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
  },
  ...indexingHeaders(),
]

export default config
