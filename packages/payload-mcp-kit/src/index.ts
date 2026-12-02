import { mcpPlugin } from '@payloadcms/plugin-mcp'
import type { CollectionSlug, Config, Plugin } from 'payload'

import { rememberKey } from './access'
import { fullCapabilities } from './capabilities'
import { isMcpEnabled } from './enabled'
import { pluginEntities, selectEntities } from './entities'
import { describeTool } from './fields/tool'
import { keysCollection } from './keys'
import { resolveMcpLabels } from './labels'
import { locateTool } from './locate/tool'
import { mediaTools } from './media/tool'
import { oauthEndpoints } from './oauth/endpoints'
import { OAUTH_PATHS } from './oauth/metadata'
import { wrapMcpEndpoints } from './oauth/wrap401'
import { patchTool } from './patch/tool'
import { richTextTools } from './richText/tools'
import type { McpKitOptions } from './types'

export { defaultMcpLabels } from './labels'
export { isMcpEnabled } from './enabled'
export { KEYS_SLUG } from './keys'
export type * from './types'

/** Pevné pravidlá práce, ktoré balík pridá k popisu webu (spec 3.1, M4 kap. 5). */
export const BASE_INSTRUCTIONS = `Pravidlá práce s obsahom:
- Pred zmenou dokument alebo global najprv prečítaj a meň len to, o čo používateľ žiada.
- „Kde je text X“ alebo „čo je na stránke /…“ → locate. Pred zmenou štruktúry (nový riadok, blok) → describe_fields.
- Jednotlivé hodnoty, riadky a bloky meň cez patch_fields (cesta, napr. \`tickets.<id>.price\`), nie posielaním celého dokumentu: update nástroje nahradia celé pole a riadkom zmenia ID.
- Texty (richText polia) čítaj a zapisuj v Markdowne: read_rich_text, write_rich_text alebo v patch_fields (set_markdown, reťazec v richText poli). Nie ako Lexical JSON.
- Obrázok najprv nahraj cez upload_media_from_url a do poľa s obrázkom pošli vrátené ID. Vzťahy na iné dokumenty sa posielajú ako ID.
- Koncepty: patch_fields a write_rich_text bez \`draft\` zachovajú stav dokumentu (publikovaný bez konceptu = zmena je hneď na webe, inak ide do konceptu); publikuje sa výslovne \`draft: false\`. Dokument s nepublikovaným konceptom (aj nová stránka) sa publikuje len s \`publishDraft: true\`, lebo na web idú všetky rozpracované zmeny konceptu — pošli ho len so súhlasom používateľa. Odpoveď povie, či je zmena na webe.
- Nová stránka z blokov: create s povinnými poľami, prázdnym poľom blokov a \`draft: true\` → dokument si prečítaj (Payload môže doplniť predvolené prázdne bloky; vyplň ich alebo odstráň) → patch_fields s insert blokov → po odsúhlasení patch_fields s \`draft: false\` a \`publishDraft: true\`.
- Globaly bez konceptov sa menia hneď na webe a v admine sa zmena nedá vrátiť. Odstránenú hodnotu vracia odpoveď patch_fields; ak treba vrátiť, použi ju.
- Mazať dokumenty cez tento server nejde; ak treba niečo zmazať, povedz používateľovi, nech to urobí v administrácii.`

const RSC = '@gym-cms/mcp/rsc'

/** „16. 11. 2026“ pre názov kľúča vydaného cez OAuth. */
const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric' }).format(
    date,
  )

/**
 * MCP server nad obsahom webu (spec docs/specs/2026-11-16-mcp.md). Zaraď ho ako posledný
 * plugin: kolekcie a globaly zoberie z configu tak, ako ich nechali predchádzajúce pluginy.
 */
export const mcpKit =
  (options: McpKitOptions): Plugin =>
  async (config: Config): Promise<Config> => {
    const enabled = isMcpEnabled()
    const labels = resolveMcpLabels(options.labels)
    const entities = selectEntities(config, options)
    const entityOptions = pluginEntities(entities)
    const tools = [
      ...richTextTools(entities),
      describeTool(entities),
      patchTool(entities),
      locateTool(entities, options.routes ?? {}),
      ...mediaTools(config, entities, options.allowHosts ?? []),
    ]

    const out = await mcpPlugin({
      ...entityOptions,
      // Vypnutý plugin ponechá kolekciu kľúčov → schéma a migrácie sú rovnaké.
      disabled: !enabled,
      userCollection: config.admin?.user as CollectionSlug | undefined,
      // Oprávnenia kľúča pre vlastné nástroje (access.ts).
      overrideAuth: rememberKey,
      overrideApiKeyCollection: keysCollection({ ...options, hidden: !enabled }, labels, entities),
      mcp: {
        tools,
        handlerOptions: { disableSse: true },
        serverOptions: {
          serverInfo: { name: options.name, version: '1.0.0' },
          instructions: `${options.instructions.trim()}\n\n${BASE_INSTRUCTIONS}`,
        },
      },
    })(config)

    // OAuth 2.1 pre claude.ai a ChatGPT (spec 5): endpointy, schválenie v admine, 401 s odkazom.
    // View sa registruje vždy (pri vypnutom MCP vráti 404): importMap tak nezávisí od env, v ktorom
    // ho niekto vygeneroval — ako kolekcia kľúčov pri schéme.
    const redirectUris = options.oauth?.redirectUris ?? []
    return {
      ...out,
      endpoints: enabled
        ? [
            ...(wrapMcpEndpoints(out.endpoints) ?? []),
            ...oauthEndpoints({
              capabilities: fullCapabilities(
                entityOptions,
                tools.map((t) => t.name),
              ),
              redirectUris,
              keyLabel: (client, date) =>
                labels.oauthKeyLabel
                  .replace('{client}', client)
                  .replace('{date}', formatDate(date)),
            }),
          ]
        : out.endpoints,
      admin: {
        ...out.admin,
        components: {
          ...out.admin?.components,
          views: {
            ...out.admin?.components?.views,
            mcpAuthorize: {
              Component: {
                path: `${RSC}#McpAuthorizeView`,
                serverProps: { mcp: { labels, redirectUris } },
              },
              path: OAUTH_PATHS.authorize,
              exact: true,
            },
          },
        },
      },
    }
  }
