import { randomBytes } from 'node:crypto'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { type APIRequestContext, expect, test } from '@playwright/test'

// MCP server: kľúč cez REST ako admin, klient z oficiálneho SDK.

/**
 * Schopnosti kľúča sú predvolene zapnuté (`DEFAULT true`); posielajú sa len vypnuté:
 * `pricing.update` → skupina globalu, `uploadMediaFromUrl` (bez bodky) → vlastný nástroj.
 */
export const capabilities = (without: string[] = []) => {
  const data: Record<string, Record<string, boolean>> = {}
  for (const item of without) {
    const [group, op] = item.includes('.') ? item.split('.') : ['payload-mcp-tool', item]
    data[group] = { ...data[group], [op]: false }
  }
  return data
}

/** Vytvorí API kľúč pre testovacieho admina. Vráti kľúč a ID na zmazanie. */
export const createKey = async (
  request: APIRequestContext,
  headers: Record<string, string>,
  without: string[] = [],
) => {
  const apiKey = randomBytes(24).toString('hex')
  const res = await request.post('/api/payload-mcp-api-keys', {
    headers,
    data: { label: `E2E ${Date.now()}`, enableAPIKey: true, apiKey, ...capabilities(without) },
  })
  expect(res.ok(), await res.text()).toBe(true)
  const { doc } = (await res.json()) as { doc: { id: number } }
  return { apiKey, id: doc.id }
}

export const connect = async (baseURL: string, apiKey: string) => {
  const client = new Client({ name: 'e2e', version: '1.0.0' })
  const transport = new StreamableHTTPClientTransport(new URL('/api/mcp', baseURL), {
    requestInit: { headers: { Authorization: `Bearer ${apiKey}` } },
  })
  await client.connect(transport)
  return client
}

/** Text prvej odpovede nástroja. */
export const call = async (client: Client, name: string, args: Record<string, unknown>) => {
  const result = await client.callTool({ name, arguments: args })
  const content = result.content as Array<{ type: string; text?: string }>
  return content.map((c) => c.text ?? '').join('\n')
}

let enabled: Promise<boolean> | undefined

/**
 * Preskočí testy, ak server beží bez MCP (`reuseExistingServer` so serverom bez
 * MCP_ENABLED): vypnutý plugin endpoint `/api/mcp` nemá → 404.
 */
export const skipWithoutMcp = async (request: APIRequestContext) => {
  enabled ??= request.post('/api/mcp').then((res) => res.status() !== 404)
  test.skip(!(await enabled), 'server beží bez MCP_ENABLED=true')
}
