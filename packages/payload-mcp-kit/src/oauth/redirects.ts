/**
 * Adresy, kam smie OAuth vrátiť kód (spec 5.2). Bez allowlistu by si cudzí „klient“ cez DCR
 * zaregistroval vlastnú adresu a kód by vylákal phishingom.
 */
export const DEFAULT_REDIRECT_URIS = [
  'https://claude.ai/api/mcp/auth_callback',
  'https://claude.com/api/mcp/auth_callback',
  'https://chatgpt.com/connector_platform_oauth_redirect',
]

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]'])

/** Natívne aplikácie (Claude Code, Desktop, MCP Inspector) — RFC 8252: ľubovoľný port a cesta. */
const isLoopback = (url: URL) => url.protocol === 'http:' && LOOPBACK.has(url.hostname)

export const isAllowedRedirect = (raw: string, extra: string[] = []): boolean => {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return false
  }
  if (url.hash || url.username || url.password) return false
  if (isLoopback(url)) return true
  return [...DEFAULT_REDIRECT_URIS, ...extra].includes(raw)
}
