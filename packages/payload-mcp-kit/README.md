# @gym-cms/mcp

MCP server nad obsahom webu na Payload 3, aby sa web dal upravovať z rozhovoru v Claude (claude.ai, Desktop, Code) a v ChatGPT. Je to Payload plugin nad oficiálnym [`@payloadcms/plugin-mcp`](https://payloadcms.com/docs/plugins/mcp).

## Čo balík robí

- **Kolekcie a globaly z configu.** Všetky okrem auth kolekcií, `payload-*` a `exclude` dostanú nástroje find, create a update (`findPosts`, `updatePricing`…). Upload kolekcie majú len find. Nástroj na mazanie ani na prácu s používateľmi neexistuje.
- **`read_rich_text` / `write_rich_text`:** richText polia (aj v skupinách, taboch, poliach a blokoch) ako Markdown, prevod podľa editora daného poľa. Zápis odmietne zmazať bloky Lexicalu (galéria a pod.), ak nepríde `force: true`.
- **`describe_fields`:** kompaktný strom polí kolekcie alebo globalu (cesta, typ, label, povinné, možnosti, cieľ vzťahu, typy blokov a ich polia); `path` vráti podstrom, nad 8 kB sa výstup skráti.
- **`patch_fields`:** zmeny podľa cesty bez prepísania dokumentu: `set`, `set_markdown`, `insert`, `move`, `remove` (riadok alebo blok). Atomicky, s hodnotami pred/po a ID nových riadkov; reťazec v richText poli (aj vnorenom) je Markdown. `expectedUpdatedAt` odmietne zápis po súbežnej úprave.
- **Pravidlo konceptov** (`patch_fields`, `write_rich_text`): bez `draft` sa zachová stav dokumentu, publikuje len `draft: false` (vždy s `_status: 'published'`); ak je posledná verzia nepublikovaný koncept, aj s `publishDraft: true` (na web idú všetky rozpracované zmeny konceptu). Nástroje pluginu `create`/`update` publikujú len s `_status: 'published'` v dátach a `update` bez neho publikovaný dokument s čakajúcim konceptom odpublikuje — preto inštrukcie posielajú AI na `patch_fields`.
- **`locate`:** kde na webe je text (bez diakritiky, aj v koncepte) a čo stojí za adresou; vráti cestu poľa pre `patch_fields`. Adresy dodá projekt v `routes`.
- **`upload_media_from_url`:** stiahne obrázok z verejnej https adresy (SSRF ochrana pri spojení, max 15 MB, MIME podľa kolekcie) a uloží ho cez Local API, teda cez storage adapter a hooky kolekcie.
- **Prístupy pre AI:** kolekcia `payload-mcp-api-keys` v admine po slovensky. Kľúč pracuje s právami svojho používateľa; admin vidí všetky kľúče, ostatní len svoje.
- **OAuth 2.1** pre claude.ai a ChatGPT: DCR bez stavu, schválenie na `/admin/mcp/authorize` (Povoliť / Zrušiť), PKCE S256, jednorazový kód → nový kľúč. `redirect_uri` sú obmedzené na claude.ai, chatgpt.com a loopback (`oauth.redirectUris` pridá ďalšie).
- **Vypínač `MCP_ENABLED=true`.** Bez neho sú endpointy a obrazovka schválenia 404 a kolekcia kľúčov je skrytá. Schéma (tabuľka kľúčov) aj importMap sú rovnaké v oboch stavoch.

## Nasadenie na ďalší web

1. Závislosť (zatiaľ len v tomto monorepe):

   ```json
   "@gym-cms/mcp": "workspace:*"
   ```

   a v `next.config.ts` pridaj balík do `transpilePackages`.

2. Plugin ako **posledný** v `payload.config.ts`, aby videl všetky kolekcie:

   ```ts
   import { mcpKit } from '@gym-cms/mcp'

   plugins: [
     // …ostatné pluginy
     mcpKit({
       name: 'Názov webu',
       instructions:
         'Čo je web zač, jazyk textov, kde je aký obsah (kolekcie a globaly podľa slugu).',
       adminGroup: 'Nastavenia',
       isAdmin: (user) => (user as { role?: string })?.role === 'admin',
     }),
   ]
   ```

   Voliteľné: `exclude` (slugy), `descriptions` (popis nástroja pre AI), `labels` (texty adminu), `oauth.redirectUris`, `allowHosts` (len testy, v produkcii sa ignoruje), `routes` (adresy webu pre `locate`):

   ```ts
   routes: {
     collections: { posts: '/blog/:slug', pages: '/:slug' }, // parameter = pole dokumentu
     globals: { home: '/', pricing: '/treningy' }, // viac globalov môže mať rovnakú cestu
   }
   ```

3. Dve route pre OAuth metadáta v koreni domény:

   ```ts
   // src/app/.well-known/oauth-protected-resource/[[...path]]/route.ts
   export {
     protectedResourceMetadata as GET,
     metadataPreflight as OPTIONS,
   } from '@gym-cms/mcp/next'

   // src/app/.well-known/oauth-authorization-server/route.ts
   export {
     authorizationServerMetadata as GET,
     metadataPreflight as OPTIONS,
   } from '@gym-cms/mcp/next'
   ```

   Ak web rezervuje slugy stránok podľa `src/app`, pridaj `.well-known`.

4. `pnpm generate:types`, `pnpm generate:importmap` a migrácia `pnpm migrate:create mcp_api_keys` (nová, existujúce sa nemenia).

5. Env: `MCP_ENABLED=true` (do `.env.example` prázdne). Na produkcii až po nasadení migrácie.

Predpoklady: admin na `/admin`, REST API na `/api` (metadáta v `exports/next.ts` počítajú s týmito cestami), `config.admin.user` je kolekcia používateľov.

## Pripojenie klientov

- **claude.ai** (Settings → Connectors → Add custom connector) a **ChatGPT** (Settings → Connectors, Developer mode): adresa `https://<web>/api/mcp`. Aplikácia otvorí `/admin/mcp/authorize`; po prihlásení a „Povoliť“ vznikne kľúč „{aplikácia} · {dátum}“.
- **Claude Code:**

  ```bash
  claude mcp add --transport http <nazov> https://<web>/api/mcp
  ```

  Prejde tým istým OAuth tokom (loopback callback). Alternatíva bez OAuth: kľúč vytvorený v admine a `--header "Authorization: Bearer <kľúč>"`.

Prístup sa odoberá zmazaním kľúča v „Prístupy pre AI“. Nový klient, ktorého `redirect_uri` nie je v allowliste, skončí pri registrácii na 400 a server zaloguje `[payload-mcp] DCR: nepovolené redirect_uris` so skutočnou adresou.

## Bezpečnosť

- Kľúč sa ukladá ako HMAC (`apiKeyIndex`), v DB nie je čitateľný. **Zmena `PAYLOAD_SECRET` zneplatní všetky kľúče aj rozpracované OAuth kódy** — klienti sa musia pripojiť znova.
- Kľúč MCP neautentifikuje REST API Payloadu (overené e2e testom), takže mimo MCP neobíde zákaz mazania.
- Vlastné admin views Payload sám neprihlasuje; obrazovka schválenia presmeruje na login sama. Formulár schválenia overuje `Origin`.
- Vlastné nástroje rešpektujú checkboxy kolekcie/globalu v kľúči (`overrideAuth` odloží kľúč do `req.context`): `describe_fields`, `read_rich_text` a `locate` potrebujú „Čítať“, `patch_fields` a `write_rich_text` „Upravovať“ danej kolekcie/globalu.
- Checkboxy schopností majú `defaultValue: true`, v DB teda `DEFAULT true`. **Nová kolekcia alebo nový nástroj v novšej verzii balíka** pridá migráciou stĺpec s `DEFAULT true`, čím schopnosť **zapne aj všetkým existujúcim kľúčom** vrátane ručne obmedzených. Migrácia nástrojov M4 preto po pridaní stĺpcov nastaví nové nástroje na `false` ručným kľúčom (`source = 'manual'`) a kľúčom z OAuth ich nechá (inak by sa konektory museli pripájať znova).

## Testy

- Unit: `src/**/*.test.ts` (spúšťa root `pnpm test`).
- E2E v projekte: `tests/e2e/mcp.spec.ts` (Playwright púšťa dev server s `MCP_ENABLED=true` a `MCP_ALLOW_HOSTS=localhost`; bez MCP sa testy preskočia).
