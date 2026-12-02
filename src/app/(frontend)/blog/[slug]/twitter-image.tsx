// OG obrázok článku (cover). Rovnaký obrázok pre Open Graph aj Twitter kartu.
import { SEO } from '@/lib/copy'
import { OG_SIZE } from '@/lib/og'
import { articleOg } from '@/lib/ogPages'
import { getPostSlugs } from '@/lib/queries'

export const alt = SEO.ogAlt
export const size = OG_SIZE
export const contentType = 'image/png'

// Publikované články pri builde (ako stránka), nový článok pri prvej požiadavke.
export const generateStaticParams = async () => (await getPostSlugs()).map((slug) => ({ slug }))

export default articleOg
