import {
  APIError,
  type Config,
  type Endpoint,
  type Plugin,
  type SanitizedCollectionConfig,
} from 'payload'

/** Endpoint, ktorým storage-s3 podpisuje priamy upload z prehliadača do R2 (`clientUploads`). */
export const SIGNED_URL_PATH = '/storage-s3-generate-signed-url'

/**
 * Typ súboru vyhovuje `upload.mimeTypes` kolekcie (`image/jpeg`, aj vzor `image/*`).
 * Parametre (`; charset=…`) a veľkosť písmen sa ignorujú.
 */
export const mimeAllowed = (mimeType: unknown, patterns: readonly string[]): boolean => {
  if (typeof mimeType !== 'string') return false
  const type = mimeType.split(';')[0].trim().toLowerCase()
  if (!type) return false
  return patterns.some((pattern) => {
    const p = pattern.trim().toLowerCase()
    return p.endsWith('/*') ? type.startsWith(p.slice(0, -1)) : type === p
  })
}

type SignedUrlBody = { collectionSlug?: unknown; mimeType?: unknown }

/**
 * Payload overí `upload.mimeTypes` až pri vytvorení dokumentu — pri `clientUploads` je súbor
 * v tej chvíli už v R2. Podpis uploadu preto odmietne nepovolený typ skôr, než ho prehliadač
 * nahrá (inak by v buckete ostal napr. HEIC, ktorý Médiá potom odmietnu).
 */
export const guardSignedUploads =
  (message: string): Plugin =>
  (config: Config): Config => ({
    ...config,
    endpoints: config.endpoints?.map((endpoint): Endpoint =>
      endpoint.path?.startsWith(SIGNED_URL_PATH) && endpoint.method === 'post'
        ? {
            ...endpoint,
            handler: async (req) => {
              if (!req.json) return endpoint.handler(req)
              const body = (await req.json()) as SignedUrlBody | undefined
              // Telo sa dá prečítať len raz; pôvodný handler ho číta znova.
              req.json = () => Promise.resolve(body)
              const slug = typeof body?.collectionSlug === 'string' ? body.collectionSlug : ''
              const collections = req.payload.collections as Record<
                string,
                { config: SanitizedCollectionConfig } | undefined
              >
              const upload = collections[slug]?.config.upload
              const types = typeof upload === 'object' ? upload.mimeTypes : undefined
              if (types?.length && !mimeAllowed(body?.mimeType, types)) {
                throw new APIError(message, 400, undefined, true)
              }
              return endpoint.handler(req)
            },
          }
        : endpoint,
    ),
  })
