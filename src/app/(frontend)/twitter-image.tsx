// OG obrázok úvodnej stránky. Rovnaký obrázok pre Open Graph aj Twitter kartu.
import { SEO } from '@/lib/copy'
import { OG_SIZE } from '@/lib/og'
import { homeOg } from '@/lib/ogPages'

export const alt = SEO.ogAlt
export const size = OG_SIZE
export const contentType = 'image/png'

export default homeOg
