// Route handlery pre /.well-known (Next app router). OAuth ich hľadá v koreni domény, mimo
// `/api`, preto ich web re-exportuje v src/app/.well-known/… (spec 3.2).
import { isMcpEnabled } from '../enabled'
import {
  authorizationServer,
  CORS_HEADERS,
  json,
  originOf,
  protectedResource,
} from '../oauth/metadata'

const notFound = () => new Response('Not Found', { status: 404 })

/** GET /.well-known/oauth-protected-resource[/api/mcp] */
export const protectedResourceMetadata = (request: Request): Response =>
  isMcpEnabled() ? json(protectedResource(originOf(request.url))) : notFound()

/** GET /.well-known/oauth-authorization-server */
export const authorizationServerMetadata = (request: Request): Response =>
  isMcpEnabled() ? json(authorizationServer(originOf(request.url))) : notFound()

export const metadataPreflight = (): Response =>
  new Response(null, { status: 204, headers: CORS_HEADERS })
