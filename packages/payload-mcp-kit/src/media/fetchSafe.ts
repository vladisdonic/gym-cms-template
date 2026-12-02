import { lookup as dnsLookup, type LookupAddress } from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { BlockList, isIP, type LookupFunction } from 'node:net'

export const MAX_BYTES = 15 * 1024 * 1024
export const TIMEOUT_MS = 20_000
export const MAX_REDIRECTS = 3

/**
 * Neverejné adresy (RFC 6890 a spol.). `BlockList` z Node porovná IPv4 pravidlá aj s IPv4-mapped
 * IPv6 (`::ffff:7f00:1`) — tak ich `URL` normalizuje a Node pri IP literáli `lookup` nevolá.
 */
const BLOCKED = new BlockList()
for (const [base, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const) {
  BLOCKED.addSubnet(base, bits, 'ipv4')
}
for (const [base, bits] of [
  ['::', 96], // ::, ::1 a IPv4-compatible (::7f00:1); IPv4-mapped kryjú IPv4 pravidlá
  ['64:ff9b::', 96], // NAT64 so zabudovanou IPv4
  ['64:ff9b:1::', 48], // lokálny NAT64
  ['100::', 64], // discard
  ['2001:db8::', 32], // dokumentácia
  ['2002::', 16], // 6to4 so zabudovanou IPv4
  ['fc00::', 7], // unique local
  ['fe80::', 10], // link-local
  ['ff00::', 8], // multicast
] as const) {
  BLOCKED.addSubnet(base, bits, 'ipv6')
}

/** Adresa mimo verejného internetu (privátna, loopback, link-local, multicast, rezervovaná). */
export const isBlockedAddress = (ip: string): boolean => {
  const version = isIP(ip)
  if (version === 0) return true
  return BLOCKED.check(ip, version === 4 ? 'ipv4' : 'ipv6')
}

/**
 * Typy, ktoré cez MCP nenahráme ani keď ich kolekcia povoľuje: SVG môže niesť skript a súbor
 * z cudzej URL (napr. podstrčený AI) by sa servíroval z domény webu.
 */
const DENIED_MIME = new Set(['image/svg+xml'])

export class FetchError extends Error {}

export type Fetched = { data: Buffer; mimetype: string; filename: string }

type Policy = {
  /** Hostitelia povolení aj cez http a na neverejných adresách (len mimo produkcie). */
  allowHosts: string[]
  /** MIME typy upload kolekcie, napr. `image/*`. */
  mimeTypes: string[]
}

const allowedHost = (host: string, policy: Policy) =>
  process.env.NODE_ENV !== 'production' && policy.allowHosts.includes(host)

/** Kontrola URL pred sťahovaním a po každom presmerovaní. */
export const checkUrl = (raw: string, policy: Policy): URL => {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new FetchError('neplatná URL.')
  }
  const exempt = allowedHost(url.hostname, policy)
  if (url.protocol !== 'https:' && !(exempt && url.protocol === 'http:')) {
    throw new FetchError('povolené sú len https adresy.')
  }
  if (url.username || url.password)
    throw new FetchError('URL nesmie obsahovať prihlasovacie údaje.')
  if (
    !exempt &&
    isIP(url.hostname.replace(/^\[|\]$/g, '')) &&
    isBlockedAddress(url.hostname.replace(/^\[|\]$/g, ''))
  ) {
    throw new FetchError('adresa nie je verejná.')
  }
  return url
}

export const matchesMime = (mime: string, allowed: string[]): boolean =>
  !DENIED_MIME.has(mime) &&
  (allowed.length === 0 ||
    allowed.some((pattern) =>
      pattern.endsWith('/*') ? mime.startsWith(pattern.slice(0, -1)) : mime === pattern,
    ))

/** DNS lookup, ktorý odmietne neverejné adresy — kontrola priamo pri spojení (bez DNS rebindingu). */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses: LookupAddress[]) => {
    if (error) return callback(error, '', 0)
    const list = Array.isArray(addresses) ? addresses : []
    const blocked = list.find((a) => isBlockedAddress(a.address))
    if (blocked || list.length === 0) {
      return callback(new FetchError('adresa nie je verejná.'), '', 0)
    }
    if (options.all)
      return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, list)
    return callback(null, list[0].address, list[0].family)
  })
}

const filenameFrom = (url: URL, disposition: string | undefined): string => {
  const fromHeader = disposition && /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1]
  const raw = fromHeader ? decodeURIComponent(fromHeader) : url.pathname.split('/').pop() || ''
  const clean = raw.replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return clean || 'obrazok'
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
}

/** Názov súboru s príponou podľa skutočného MIME typu. */
export const withExtension = (filename: string, mimetype: string): string => {
  const ext = EXTENSIONS[mimetype]
  if (!ext) return filename
  const base = filename.replace(/\.[^.]+$/, '')
  return `${base}.${ext}`
}

const get = (url: URL, policy: Policy): Promise<http.IncomingMessage> =>
  new Promise((resolve, reject) => {
    const exempt = allowedHost(url.hostname, policy)
    const client = url.protocol === 'http:' ? http : https
    const request = client.get(
      url,
      {
        lookup: exempt ? undefined : safeLookup,
        headers: { 'user-agent': 'payload-mcp/1.0', accept: policy.mimeTypes.join(', ') || '*/*' },
        timeout: TIMEOUT_MS,
      },
      resolve,
    )
    request.on('timeout', () => request.destroy(new FetchError('sťahovanie trvalo príliš dlho.')))
    request.on('error', reject)
  })

/** Stiahne súbor z verejnej https adresy s limitmi zo specu 4.2. */
export const fetchSafe = async (raw: string, policy: Policy): Promise<Fetched> => {
  let url = checkUrl(raw, policy)
  const deadline = Date.now() + TIMEOUT_MS

  for (let redirects = 0; ; redirects++) {
    const response = await get(url, policy)
    const status = response.statusCode ?? 0

    if (status >= 300 && status < 400 && response.headers.location) {
      response.resume()
      if (redirects >= MAX_REDIRECTS) throw new FetchError('príliš veľa presmerovaní.')
      url = checkUrl(new URL(response.headers.location, url).toString(), policy)
      continue
    }
    if (status !== 200) {
      response.resume()
      throw new FetchError(`server vrátil HTTP ${status}.`)
    }

    const mimetype = (response.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
    if (!mimetype || !matchesMime(mimetype, policy.mimeTypes)) {
      response.resume()
      throw new FetchError(`typ súboru „${mimetype || 'neznámy'}“ sa nedá nahrať.`)
    }
    const declared = Number(response.headers['content-length'] ?? 0)
    if (declared > MAX_BYTES) {
      response.destroy()
      throw new FetchError('súbor je väčší ako 15 MB.')
    }

    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of response) {
      size += (chunk as Buffer).length
      if (size > MAX_BYTES) {
        response.destroy()
        throw new FetchError('súbor je väčší ako 15 MB.')
      }
      if (Date.now() > deadline) {
        response.destroy()
        throw new FetchError('sťahovanie trvalo príliš dlho.')
      }
      chunks.push(chunk as Buffer)
    }

    const filename = withExtension(
      filenameFrom(url, response.headers['content-disposition']),
      mimetype,
    )
    return { data: Buffer.concat(chunks), mimetype, filename }
  }
}
