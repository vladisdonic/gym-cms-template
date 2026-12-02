import { createHash, createHmac, randomUUID } from 'node:crypto'

import { jwtVerify, SignJWT } from 'jose'

/** Kľúč pre podpis OAuth tokenov odvodený zo secretu Payloadu (iný účel než JWT prihlásenia). */
const signingKey = (secret: string) =>
  new Uint8Array(createHmac('sha256', secret).update('payload-mcp-oauth').digest())

const ISSUER = 'payload-mcp'

export type ClientClaims = { name: string; redirect_uris: string[] }

export type CodeClaims = {
  /** ID používateľa, ktorý prístup povolil. */
  sub: string
  /** `client_id`, pre ktorý bol kód vydaný. */
  client: string
  redirect_uri: string
  code_challenge: string
  jti: string
}

export const CODE_TTL_SECONDS = 5 * 60

/** `client_id` pri DCR: podpísané meno a povolené `redirect_uri`, nič sa neukladá. */
export const signClient = (secret: string, claims: ClientClaims) =>
  new SignJWT({ ...claims, typ: 'client' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(ISSUER)
    .setIssuedAt()
    .sign(signingKey(secret))

export const verifyClient = async (
  secret: string,
  clientId: string,
): Promise<ClientClaims | null> => {
  try {
    const { payload } = await jwtVerify(clientId, signingKey(secret), { issuer: ISSUER })
    if (payload.typ !== 'client' || typeof payload.name !== 'string') return null
    const uris = payload.redirect_uris
    if (!Array.isArray(uris) || !uris.every((u) => typeof u === 'string')) return null
    return { name: payload.name, redirect_uris: uris as string[] }
  } catch {
    return null
  }
}

export const signCode = (secret: string, claims: Omit<CodeClaims, 'jti'>) =>
  new SignJWT({ ...claims, typ: 'code' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setJti(randomUUID())
    .setExpirationTime(`${CODE_TTL_SECONDS}s`)
    .sign(signingKey(secret))

export const verifyCode = async (secret: string, code: string): Promise<CodeClaims | null> => {
  try {
    const { payload } = await jwtVerify(code, signingKey(secret), { issuer: ISSUER })
    const { typ, sub, client, redirect_uri, code_challenge, jti } = payload
    if (typ !== 'code' || !sub || !jti) return null
    if (typeof client !== 'string' || typeof redirect_uri !== 'string') return null
    if (typeof code_challenge !== 'string') return null
    return { sub, client, redirect_uri, code_challenge, jti }
  } catch {
    return null
  }
}

/** PKCE S256: BASE64URL(SHA256(code_verifier)) === code_challenge. */
export const pkceChallenge = (verifier: string) =>
  createHash('sha256').update(verifier).digest('base64url')

export const verifyPkce = (verifier: string, challenge: string): boolean =>
  /^[A-Za-z0-9._~-]{43,128}$/.test(verifier) && pkceChallenge(verifier) === challenge
