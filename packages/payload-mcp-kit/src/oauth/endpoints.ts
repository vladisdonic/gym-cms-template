import { randomBytes } from 'node:crypto'

import type { Endpoint, PayloadHandler, PayloadRequest } from 'payload'

import { KEYS_SLUG } from '../keys'
import { CORS_HEADERS, json, OAUTH_PATHS, originOf } from './metadata'
import { isAllowedRedirect } from './redirects'
import { signClient, signCode, verifyClient, verifyCode, verifyPkce } from './tokens'

type Options = {
  /** Dáta kľúča so všetkými schopnosťami (`fullCapabilities`). */
  capabilities: Record<string, unknown>
  /** Ďalšie povolené `redirect_uri` (`options.oauth.redirectUris`). */
  redirectUris: string[]
  /** Názov kľúča v admine: „{client} · {dátum}“. */
  keyLabel: (client: string, date: Date) => string
}

const oauthError = (error: string, description: string, status = 400) =>
  json({ error, error_description: description }, status)

/** Telo POST ako JSON alebo `application/x-www-form-urlencoded`. */
const readBody = async (req: PayloadRequest): Promise<Record<string, unknown>> => {
  const type = req.headers.get('content-type') ?? ''
  try {
    if (type.includes('application/json')) return ((await req.json?.()) ?? {}) as never
    const text = (await req.text?.()) ?? ''
    return Object.fromEntries(new URLSearchParams(text))
  } catch {
    return {}
  }
}

const str = (value: unknown) => (typeof value === 'string' ? value : '')

const preflight: PayloadHandler = () => new Response(null, { status: 204, headers: CORS_HEADERS })

/** Parametre autorizačnej požiadavky — spoločné pre admin view aj schválenie. */
export type AuthorizeParams = {
  client_id: string
  redirect_uri: string
  state: string
  code_challenge: string
  code_challenge_method: string
  response_type: string
}

export type CheckedAuthorize =
  { ok: true; client: { name: string }; params: AuthorizeParams } | { ok: false; reason: string }

export const checkAuthorize = async (
  secret: string,
  raw: Record<string, unknown>,
  redirectUris: string[],
): Promise<CheckedAuthorize> => {
  const params: AuthorizeParams = {
    client_id: str(raw.client_id),
    redirect_uri: str(raw.redirect_uri),
    state: str(raw.state),
    code_challenge: str(raw.code_challenge),
    code_challenge_method: str(raw.code_challenge_method),
    response_type: str(raw.response_type),
  }
  const client = await verifyClient(secret, params.client_id)
  if (!client) return { ok: false, reason: 'neznámy klient (client_id)' }
  if (!client.redirect_uris.includes(params.redirect_uri)) {
    return { ok: false, reason: 'redirect_uri nepatrí klientovi' }
  }
  if (!isAllowedRedirect(params.redirect_uri, redirectUris)) {
    return { ok: false, reason: 'redirect_uri nie je povolené' }
  }
  if (params.response_type !== 'code') return { ok: false, reason: 'response_type musí byť code' }
  if (params.code_challenge_method !== 'S256' || !params.code_challenge) {
    return { ok: false, reason: 'chýba PKCE (code_challenge, S256)' }
  }
  return { ok: true, client: { name: client.name }, params }
}

const redirectTo = (uri: string, query: Record<string, string>) => {
  const url = new URL(uri)
  for (const [key, value] of Object.entries(query)) if (value) url.searchParams.set(key, value)
  return new Response(null, { status: 303, headers: { Location: url.toString() } })
}

export const oauthEndpoints = (options: Options): Endpoint[] => [
  // RFC 7591 — dynamická registrácia klienta bez stavu.
  {
    path: OAUTH_PATHS.register,
    method: 'post',
    handler: async (req) => {
      const body = await readBody(req)
      const uris = Array.isArray(body.redirect_uris) ? body.redirect_uris.map(str) : []
      if (uris.length === 0 || !uris.every((u) => isAllowedRedirect(u, options.redirectUris))) {
        // Adresy nie sú tajné; log ukáže skutočný callback nového klienta (doplniť do allowlistu).
        req.payload.logger.warn({
          msg: '[payload-mcp] DCR: nepovolené redirect_uris',
          redirect_uris: uris,
        })
        return oauthError('invalid_redirect_uri', 'redirect_uris nie sú povolené pre tento server.')
      }
      const name = (str(body.client_name).trim() || 'AI klient').slice(0, 100)
      const clientId = await signClient(req.payload.secret, { name, redirect_uris: uris })
      return json(
        {
          client_id: clientId,
          client_name: name,
          redirect_uris: uris,
          client_id_issued_at: Math.floor(Date.now() / 1000),
          grant_types: ['authorization_code'],
          response_types: ['code'],
          token_endpoint_auth_method: 'none',
        },
        201,
      )
    },
  },
  { path: OAUTH_PATHS.register, method: 'options', handler: preflight },

  // Formulár z admin view „Povoliť / Zrušiť“ (cookie session Payloadu).
  {
    path: OAUTH_PATHS.approve,
    method: 'post',
    handler: async (req) => {
      const origin = originOf(req.url ?? '')
      // CSRF: formulár smie prísť len z adminu tohto webu (Payload navyše cookie
      // z cudzieho Origin neprijme).
      if (req.headers.get('origin') !== origin) {
        return oauthError('invalid_request', 'Neplatný pôvod požiadavky.', 403)
      }
      if (!req.user || req.user.collection !== req.payload.config.admin.user) {
        return oauthError('access_denied', 'Najprv sa prihlás do administrácie.', 401)
      }
      const body = await readBody(req)
      const checked = await checkAuthorize(req.payload.secret, body, options.redirectUris)
      if (!checked.ok) return oauthError('invalid_request', checked.reason)
      const { params } = checked

      if (str(body.decision) !== 'allow') {
        return redirectTo(params.redirect_uri, { error: 'access_denied', state: params.state })
      }
      const code = await signCode(req.payload.secret, {
        sub: String(req.user.id),
        client: params.client_id,
        redirect_uri: params.redirect_uri,
        code_challenge: params.code_challenge,
      })
      return redirectTo(params.redirect_uri, { code, state: params.state })
    },
  },

  // Výmena kódu za prístupový token = nový API kľúč pluginu.
  {
    path: OAUTH_PATHS.token,
    method: 'post',
    handler: async (req) => {
      const body = await readBody(req)
      if (str(body.grant_type) !== 'authorization_code') {
        return oauthError('unsupported_grant_type', 'Podporované je len authorization_code.')
      }
      const { secret } = req.payload
      const code = await verifyCode(secret, str(body.code))
      if (!code) return oauthError('invalid_grant', 'Kód je neplatný alebo vypršal.')
      // Verejný klient musí poslať client_id (RFC 6749 4.1.3); kód je naň viazaný.
      if (str(body.client_id) !== code.client) {
        return oauthError('invalid_grant', 'Kód patrí inému klientovi alebo chýba client_id.')
      }
      if (str(body.redirect_uri) !== code.redirect_uri) {
        return oauthError('invalid_grant', 'redirect_uri sa nezhoduje.')
      }
      if (!verifyPkce(str(body.code_verifier), code.code_challenge)) {
        return oauthError('invalid_grant', 'PKCE overenie zlyhalo.')
      }
      const client = await verifyClient(secret, code.client)
      if (!client) return oauthError('invalid_client', 'Neznámy klient.')

      const userSlug = req.payload.config.admin.user
      const user = await req.payload
        .findByID({ collection: userSlug as never, id: code.sub, depth: 0, disableErrors: true })
        .catch(() => null)
      if (!user) return oauthError('invalid_grant', 'Používateľ už neexistuje.')

      const apiKey = randomBytes(32).toString('base64url')
      try {
        await req.payload.create({
          collection: KEYS_SLUG as never,
          data: {
            ...options.capabilities,
            // ID z DB (číslo pri Postgrese), nie reťazec z JWT
            user: (user as { id: number | string }).id,
            label: options.keyLabel(client.name, new Date()),
            source: 'oauth',
            oauthJti: code.jti,
            enableAPIKey: true,
            apiKey,
          } as never,
          // Pole `user` má v pluginu create: false (proti vydávaniu kľúčov za iných);
          // tu je používateľ overený podpísaným kódom.
          overrideAccess: true,
          depth: 0,
        })
      } catch (error) {
        // Unikátny `oauthJti`: kód už bol vymenený.
        if (JSON.stringify((error as { data?: unknown }).data ?? '').includes('oauthJti')) {
          return oauthError('invalid_grant', 'Kód už bol použitý.')
        }
        req.payload.logger.error({ err: error, msg: '[payload-mcp] Vydanie kľúča zlyhalo' })
        return oauthError('server_error', 'Kľúč sa nepodarilo vydať.', 500)
      }
      return json({ access_token: apiKey, token_type: 'Bearer' })
    },
  },
  { path: OAUTH_PATHS.token, method: 'options', handler: preflight },
]
