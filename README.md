# Gym Starter

> **English:** A ready-to-deploy website **and** CMS in a single Next.js app for martial-arts / fitness clubs (Muay Thai look). Built on Next.js App Router + Payload CMS 3 + Postgres, with optional Cloudflare R2 media. Club staff edit the schedule, pricing, blog, fighters, coaches and SEO in the admin, not in code. Includes a reusable Payload admin kit and an MCP server package so AI assistants can manage content safely. All demo content is fictional. Docs below are in Slovak; MIT licensed.


Hotová šablóna webu pre bojový klub (Muay Thai štýl, tmavý „heritage“ vzhľad) **aj s redakčným systémom v jednej aplikácii**. Web a administrácia bežia v jednom projekte: [Next.js](https://nextjs.org) (App Router) + [Payload CMS 3](https://payloadcms.com), Postgres a voliteľne Cloudflare R2 na médiá. Všetko, čo klub mení (rozvrh, cenník, články, zápasníci, tréneri, kontakty, SEO), sa upravuje v administrácii, nie v kóde.

Obsah v šablóne je **fiktívny** (názvy, osoby, adresy, fotky sú vygenerované ukážky). Po nasadení ho prepíšete v administrácii.

## Čo obsahuje

- Úvodná stránka so scroll animáciami (GSAP + Lenis), príbeh klubu, zápasníci, časová os, klubový poriadok, kvíz „Nájdi svoj tréning“ a mapa trasy
- Tréningy: skupiny, týždenný rozvrh s filtrami, cenník, prvý tréning (výber termínu a `.ics` súbor)
- Blog s článkami z Lexicalu (galéria, výsledky, citáty) a landing stránky z blokov (page builder)
- SEO: JSON-LD, sitemap, robots, Open Graph, presmerovania zo starého webu (`src/lib/redirects.ts`)
- Administrácia s vlastným vzhľadom (balík `packages/payload-admin-kit`): paleta ⌘K, náhľad dokumentu, uložené pohľady, filtre, ručné radenie, týždenný pohľad rozvrhu
- Voliteľný MCP server (`packages/payload-mcp-kit`) na úpravu obsahu z AI klientov; zapína sa `MCP_ENABLED=true`
- Prístupnosť (axe), reduced motion, Lighthouse CI, unit aj e2e testy

## Rýchly štart

Potrebujete Node podľa `.nvmrc`, [pnpm](https://pnpm.io) a Docker (lokálny Postgres).

```bash
cp .env.example .env     # doplňte PAYLOAD_SECRET (ľubovoľný dlhý náhodný reťazec)
pnpm install
pnpm db:up               # Postgres 16 v Dockeri
pnpm dev                 # http://localhost:3000, administrácia na /admin
pnpm seed                # naplní CMS ukážkovým obsahom a médiami
```

Pri prvom otvorení `/admin` vytvoríte administrátorský účet.

## Konfigurácia

Premenné sú v `.env.example`:

| Premenná                         | Účel                                                                     |
| -------------------------------- | ------------------------------------------------------------------------ |
| `DATABASE_URL`                   | pripojenie na Postgres                                                   |
| `PAYLOAD_SECRET`                 | tajomstvo Payloadu                                                       |
| `NEXT_PUBLIC_SITE_URL`           | verejná adresa webu                                                      |
| `SITE_INDEXABLE`                 | povolí indexovanie vyhľadávačmi                                          |
| `R2_*`                           | úložisko médií na Cloudflare R2 (bez nich sa ukladá lokálne do `/media`) |
| `CRON_SECRET`                    | ochrana denného cron endpointu na revalidáciu                            |
| `RESEND_API_KEY`                 | e-maily (voliteľné)                                                      |
| `MCP_ENABLED`, `MCP_ALLOW_HOSTS` | voliteľný MCP server                                                     |

## Prispôsobenie vlastnému klubu

1. Prepíšte obsah v administrácii (Nastavenia webu, Domov, Cenník, Rozvrh, Tréneri, Blog…).
2. Vymeňte logo (`public/logo.png`, `logo.avif`, `logo-304.avif`) a ikony (`src/app/icon.png`, `apple-icon.png`).
3. Texty rozhrania sú v `src/lib/copy.ts`, vzhľad v `src/styles/` (čisté CSS, bez Tailwindu).
4. Ukážkový obsah a médiá pre `pnpm seed` sú v `scripts/seed/` (`content.ts`, `assets/`).
5. Presmerovania zo starého webu upravte v `src/lib/redirects.ts`.

## Príkazy

```bash
pnpm typecheck     # TypeScript
pnpm lint          # ESLint
pnpm test          # unit testy (Vitest)
pnpm test:e2e      # e2e testy (Playwright, potrebuje bežiacu DB)
pnpm build         # produkčný build
pnpm migrate       # migrácie Payloadu
```

Po zmene schémy: `pnpm generate:types`, `pnpm generate:importmap` a `pnpm migrate:create <nazov>`.

## Nasadenie

Určené pre Vercel (`vercel.json`, `pnpm build:vercel` spustí migrácie) s Postgres databázou (napr. Neon) a médiami na R2. Denná revalidácia beží cez cron `/api/cron/revalidate` chránený `CRON_SECRET`.

## Štruktúra

```
src/            web, kolekcie, globaly, komponenty, štýly
packages/       payload-admin-kit (vzhľad administrácie), payload-mcp-kit (MCP)
scripts/seed/   ukážkový obsah a médiá
tests/          unit a e2e testy
```

## Licencia

[MIT](LICENSE) © 2026 vladisdonic. Fonty a knižnice tretích strán majú vlastné licencie.
