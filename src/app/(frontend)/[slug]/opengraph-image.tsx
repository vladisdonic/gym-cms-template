// OG obrázok landing stránky. Rovnaký obrázok pre Open Graph aj Twitter kartu.
import { SEO } from '@/lib/copy'
import { OG_SIZE } from '@/lib/og'
import { landingOg } from '@/lib/ogPages'
import { getPageSlugs } from '@/lib/queries'

export const alt = SEO.ogAlt
export const size = OG_SIZE
export const contentType = 'image/png'

// Publikované stránky pri builde (ako stránka), nová stránka pri prvej požiadavke.
export const generateStaticParams = async () => (await getPageSlugs()).map((slug) => ({ slug }))

export default landingOg
