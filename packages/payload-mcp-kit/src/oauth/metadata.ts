/** Cesty OAuth (Payload endpointy sú pod `/api`, schválenie je admin view). */
export const OAUTH_PATHS = {
  register: '/mcp-oauth/register',
  approve: '/mcp-oauth/approve',
  token: '/mcp-oauth/token',
  authorize: '/mcp/authorize',
} as const

/** Origin, pod ktorým klient server volá (na Verceli správna doména aj pre preview). */
export const originOf = (url: string, serverURL?: string): string =>
  serverURL ? new URL(serverURL).origin : new URL(url).origin

export const resourceMetadataUrl = (origin: string, apiRoute = '/api') =>
  `${origin}/.well-known/oauth-protected-resource${apiRoute}/mcp`

/** RFC 9728 — chránený zdroj `/api/mcp`. */
export const protectedResource = (origin: string, apiRoute = '/api') => ({
  resource: `${origin}${apiRoute}/mcp`,
  authorization_servers: [origin],
  bearer_methods_supported: ['header'],
})

/** RFC 8414 — autorizačný server (len authorization_code + PKCE, verejní klienti). */
export const authorizationServer = (origin: string, apiRoute = '/api', adminRoute = '/admin') => ({
  issuer: origin,
  authorization_endpoint: `${origin}${adminRoute}${OAUTH_PATHS.authorize}`,
  token_endpoint: `${origin}${apiRoute}${OAUTH_PATHS.token}`,
  registration_endpoint: `${origin}${apiRoute}${OAUTH_PATHS.register}`,
  response_types_supported: ['code'],
  grant_types_supported: ['authorization_code'],
  code_challenge_methods_supported: ['S256'],
  token_endpoint_auth_methods_supported: ['none'],
})

/** CORS pre klientov v prehliadači (MCP Inspector); tokeny nejdú cez cookies. */
export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, mcp-protocol-version',
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
      ...headers,
    },
  })
