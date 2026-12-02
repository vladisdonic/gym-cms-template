import { afterEach, describe, expect, it, vi } from 'vitest'

import { checkUrl, isBlockedAddress, matchesMime, withExtension } from './fetchSafe'

const policy = { allowHosts: [], mimeTypes: ['image/*'] }

describe('isBlockedAddress', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '::1',
    '::',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    'ff02::1',
    '::ffff:127.0.0.1',
    // tvary, na ktoré URL normalizuje IPv4-mapped/compatible a NAT64 (review: SSRF obchádzka)
    '::ffff:7f00:1',
    '::ffff:a9fe:a9fe',
    '::7f00:1',
    '64:ff9b::a9fe:a9fe',
    '2002:7f00:1::',
    'nie-ip',
  ])('blokuje %s', (ip) => expect(isBlockedAddress(ip)).toBe(true))

  it.each([
    'https://[::ffff:127.0.0.1]/',
    'https://[::ffff:169.254.169.254]/x',
    'https://[::127.0.0.1]/',
  ])('checkUrl zamietne IP literál %s', (raw) =>
    expect(() => checkUrl(raw, { allowHosts: [], mimeTypes: [] })).toThrow(/verejná/),
  )

  it.each(['8.8.8.8', '172.32.0.1', '104.16.0.1', '2606:4700::1111', '::ffff:8.8.8.8'])(
    'povolí %s',
    (ip) => expect(isBlockedAddress(ip)).toBe(false),
  )
})

describe('checkUrl', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('len https bez prihlasovacích údajov a bez neverejnej IP', () => {
    expect(checkUrl('https://example.com/a.jpg', policy).hostname).toBe('example.com')
    expect(() => checkUrl('http://example.com/a.jpg', policy)).toThrow(/https/)
    expect(() => checkUrl('ftp://example.com/a.jpg', policy)).toThrow(/https/)
    expect(() => checkUrl('https://user:pw@example.com/', policy)).toThrow(/prihlasovacie/)
    expect(() => checkUrl('https://127.0.0.1/', policy)).toThrow(/verejná/)
    expect(() => checkUrl('https://[::1]/', policy)).toThrow(/verejná/)
    expect(() => checkUrl('nie url', policy)).toThrow(/neplatná/)
  })

  it('allowHosts povolí http na localhost len mimo produkcie', () => {
    const local = { ...policy, allowHosts: ['localhost'] }
    vi.stubEnv('NODE_ENV', 'development')
    expect(checkUrl('http://localhost:3000/icon.png', local).port).toBe('3000')
    vi.stubEnv('NODE_ENV', 'production')
    expect(() => checkUrl('http://localhost:3000/icon.png', local)).toThrow(/https/)
  })
})

describe('matchesMime a withExtension', () => {
  it('MIME podľa vzorov kolekcie', () => {
    expect(matchesMime('image/png', ['image/*'])).toBe(true)
    expect(matchesMime('video/mp4', ['image/*', 'video/mp4'])).toBe(true)
    expect(matchesMime('text/html', ['image/*'])).toBe(false)
    expect(matchesMime('text/html', [])).toBe(true)
    // SVG môže niesť skript — cez MCP nikdy, ani keď ho kolekcia povoľuje
    expect(matchesMime('image/svg+xml', ['image/*'])).toBe(false)
    expect(matchesMime('image/svg+xml', ['image/svg+xml'])).toBe(false)
    expect(matchesMime('image/svg+xml', [])).toBe(false)
  })

  it('prípona podľa skutočného typu', () => {
    expect(withExtension('fotka.php', 'image/jpeg')).toBe('fotka.jpg')
    expect(withExtension('obrazok', 'image/webp')).toBe('obrazok.webp')
    expect(withExtension('subor.bin', 'application/x-foo')).toBe('subor.bin')
  })
})
