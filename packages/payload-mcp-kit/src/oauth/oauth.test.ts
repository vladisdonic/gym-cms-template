import { SignJWT } from 'jose'
import type { PayloadRequest } from 'payload'
import { describe, expect, it } from 'vitest'

import { fullCapabilities } from '../capabilities'
import { authorizationServer, protectedResource, resourceMetadataUrl } from './metadata'
import { isAllowedRedirect } from './redirects'
import { pkceChallenge, signClient, signCode, verifyClient, verifyCode, verifyPkce } from './tokens'
import { withAuthChallenge } from './wrap401'

const SECRET = 'test-secret'

describe('client_id a kód', () => {
  it('client_id: podpis, iný secret neprejde', async () => {
    const id = await signClient(SECRET, {
      name: 'Claude',
      redirect_uris: ['http://localhost:1/cb'],
    })
    expect(await verifyClient(SECRET, id)).toEqual({
      name: 'Claude',
      redirect_uris: ['http://localhost:1/cb'],
    })
    expect(await verifyClient('iny', id)).toBeNull()
    expect(await verifyClient(SECRET, 'nezmysel')).toBeNull()
  })

  it('kód nie je client_id a naopak', async () => {
    const id = await signClient(SECRET, { name: 'X', redirect_uris: [] })
    const code = await signCode(SECRET, {
      sub: '1',
      client: id,
      redirect_uri: 'http://localhost:1/cb',
      code_challenge: 'c',
    })
    expect(await verifyCode(SECRET, id)).toBeNull()
    expect(await verifyClient(SECRET, code)).toBeNull()
    const claims = await verifyCode(SECRET, code)
    expect(claims?.sub).toBe('1')
    expect(claims?.jti).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('vypršaný kód neprejde', async () => {
    const { createHmac } = await import('node:crypto')
    const key = new Uint8Array(createHmac('sha256', SECRET).update('payload-mcp-oauth').digest())
    const expired = await new SignJWT({
      typ: 'code',
      client: 'c',
      redirect_uri: 'r',
      code_challenge: 'x',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer('payload-mcp')
      .setSubject('1')
      .setJti('j')
      .setExpirationTime(Math.floor(Date.now() / 1000) - 10)
      .sign(key)
    expect(await verifyCode(SECRET, expired)).toBeNull()
  })

  it('PKCE S256 (RFC 7636 príklad)', () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
    expect(pkceChallenge(verifier)).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
    expect(verifyPkce(verifier, 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')).toBe(true)
    expect(verifyPkce('kratky', pkceChallenge('kratky'))).toBe(false)
    expect(verifyPkce(verifier, 'iny')).toBe(false)
  })
})

describe('isAllowedRedirect', () => {
  it.each([
    'https://claude.ai/api/mcp/auth_callback',
    'https://chatgpt.com/connector_platform_oauth_redirect',
    'http://localhost:6274/oauth/callback',
    'http://127.0.0.1:33418/callback',
    'http://[::1]:8080/',
  ])('povolí %s', (uri) => expect(isAllowedRedirect(uri)).toBe(true))

  it.each([
    'https://claude.ai/api/mcp/auth_callback/x',
    'https://evil.claude.ai/api/mcp/auth_callback',
    'http://claude.ai/api/mcp/auth_callback',
    'https://localhost/callback',
    'http://localhost.evil.com/cb',
    'http://localhost:1/cb#frag',
    'nie url',
  ])('zamietne %s', (uri) => expect(isAllowedRedirect(uri)).toBe(false))

  it('extra adresy len presne', () => {
    const extra = ['https://app.example.com/cb']
    expect(isAllowedRedirect('https://app.example.com/cb', extra)).toBe(true)
    expect(isAllowedRedirect('https://app.example.com/cb2', extra)).toBe(false)
  })
})

describe('metadata', () => {
  it('chránený zdroj a autorizačný server', () => {
    expect(protectedResource('https://web.sk')).toMatchObject({
      resource: 'https://web.sk/api/mcp',
      authorization_servers: ['https://web.sk'],
    })
    expect(authorizationServer('https://web.sk')).toMatchObject({
      issuer: 'https://web.sk',
      authorization_endpoint: 'https://web.sk/admin/mcp/authorize',
      token_endpoint: 'https://web.sk/api/mcp-oauth/token',
      registration_endpoint: 'https://web.sk/api/mcp-oauth/register',
    })
    expect(resourceMetadataUrl('https://web.sk')).toBe(
      'https://web.sk/.well-known/oauth-protected-resource/api/mcp',
    )
  })
})

describe('fullCapabilities', () => {
  it('všetko, čo server ponúka, a nástroje', () => {
    expect(
      fullCapabilities(
        {
          collections: {
            'schedule-slots': {
              enabled: { find: true, create: true, update: true, delete: false },
            },
            media: { enabled: { find: true } },
          },
          globals: { pricing: { enabled: { find: true, update: true } } },
        },
        ['read_rich_text'],
      ),
    ).toEqual({
      scheduleSlots: { find: true, create: true, update: true },
      media: { find: true },
      pricing: { find: true, update: true },
      'payload-mcp-tool': { readRichText: true },
    })
  })
})

describe('withAuthChallenge', () => {
  const req = (authorization?: string) =>
    ({
      url: 'https://web.sk/api/mcp',
      headers: new Headers(authorization ? { authorization } : {}),
      payload: { config: { routes: { api: '/api' } } },
    }) as unknown as PayloadRequest

  const ok = async () => new Response('ok')
  const header = (res: Response) => res.headers.get('www-authenticate')

  it('bez Bearer → 401 s odkazom na metadata', async () => {
    const res = await withAuthChallenge(ok)(req())
    expect(res.status).toBe(401)
    expect(header(res)).toBe(
      'Bearer resource_metadata="https://web.sk/.well-known/oauth-protected-resource/api/mcp"',
    )
  })

  it('neplatný kľúč (UnauthorizedError) → 401 s hlavičkou', async () => {
    const fail = async () => {
      throw Object.assign(new Error('x'), { status: 401 })
    }
    const res = await withAuthChallenge(fail)(req('Bearer zly'))
    expect(res.status).toBe(401)
    expect(header(res)).toContain('resource_metadata')
  })

  it('platný kľúč → odpoveď pluginu', async () => {
    const res = await withAuthChallenge(ok)(req('Bearer dobry'))
    expect(await res.text()).toBe('ok')
  })

  // Nástroj beží počas čítania streamu; revalidatePath musí dobehnúť pred návratom handlera.
  const lazyStream = (log: string[]) => async () =>
    new Response(
      new ReadableStream({
        async pull(controller) {
          await new Promise((r) => setTimeout(r, 20))
          log.push('nástroj dobehol')
          controller.enqueue(new TextEncoder().encode('data: {"result":1}\n\n'))
          controller.close()
        },
      }),
      { headers: { 'content-type': 'text/event-stream' } },
    )

  it('complete: odpoveď sa dočíta ešte v handleri', async () => {
    const log: string[] = []
    const res = await withAuthChallenge(lazyStream(log), { complete: true })(req('Bearer dobry'))
    expect(log).toEqual(['nástroj dobehol'])
    expect(res.headers.get('content-type')).toBe('text/event-stream')
    expect(await res.text()).toBe('data: {"result":1}\n\n')
  })

  it('bez complete (GET, SSE) sa stream nečaká', async () => {
    const log: string[] = []
    const res = await withAuthChallenge(lazyStream(log))(req('Bearer dobry'))
    expect(log).toEqual([])
    await res.text()
    expect(log).toEqual(['nástroj dobehol'])
  })
})
