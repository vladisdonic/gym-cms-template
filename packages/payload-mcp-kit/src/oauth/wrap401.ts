import type { Endpoint, PayloadHandler } from 'payload'

import { json, originOf, resourceMetadataUrl } from './metadata'

const isUnauthorized = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  ((error as { status?: unknown }).status === 401 ||
    (error as { name?: unknown }).name === 'UnauthorizedError')

/**
 * `mcp-handler` vráti odpoveď hneď ako stream a nástroj (aj hooky kolekcií s `revalidatePath`)
 * dobehne až počas čítania tela, po návrate route handlera. Next vtedy revalidácie z requestu
 * už nespracuje a web ostane neaktuálny (overené na produkčnom builde). POST nesie jednu
 * JSON-RPC správu, telo sa preto dočíta ešte v handleri.
 */
export const settle = async (response: Response): Promise<Response> => {
  if (!response.body) return response
  const body = await response.arrayBuffer()
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  })
}

/**
 * Plugin pri chýbajúcom alebo neplatnom kľúči vráti 401 bez `WWW-Authenticate`; klienti MCP
 * podľa tejto hlavičky nájdu OAuth (spec 5.1, krok 1).
 */
export const withAuthChallenge =
  (handler: PayloadHandler, { complete = false } = {}): PayloadHandler =>
  async (req) => {
    const origin = originOf(req.url ?? '')
    const challenge = () =>
      json({ error: 'unauthorized' }, 401, {
        'WWW-Authenticate': `Bearer resource_metadata="${resourceMetadataUrl(origin, req.payload.config.routes.api)}"`,
      })

    if (!req.headers.get('authorization')?.startsWith('Bearer ')) return challenge()
    try {
      const response = await handler(req)
      if (response.status === 401) return challenge()
      return complete ? await settle(response) : response
    } catch (error) {
      if (isUnauthorized(error)) return challenge()
      throw error
    }
  }

export const wrapMcpEndpoints = (endpoints: Endpoint[] | undefined): Endpoint[] | undefined =>
  endpoints?.map((endpoint) =>
    endpoint.path === '/mcp'
      ? {
          ...endpoint,
          // GET je dlhý SSE stream servera → nedočítava sa.
          handler: withAuthChallenge(endpoint.handler, { complete: endpoint.method === 'post' }),
        }
      : endpoint,
  )
