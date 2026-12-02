/** Pomocné funkcie článku `/blog/[slug]`: adresy na zdieľanie a dátumy hlavičky. */
import { formatDate, formatDateLong } from './format'
import { articlePath, siteUrl } from './preview'

/** Absolútna adresa článku — kopírovanie odkazu a Facebook sharer. */
export const articleUrl = (slug: string) => `${siteUrl()}${articlePath(slug)}`

export const facebookShareUrl = (url: string) =>
  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`

/**
 * Dátum v hlavičke („Sobota 03. 10. 2026“) a v boku („03. 10. 2026“). Článok s `dateLabel`
 * („Každý mesiac“, „[dátum] 2026“) má syntetický `publishedAt` len kvôli poradiu —
 * zobrazí sa text z CMS.
 */
export const articleDates = (post: { publishedAt: string; dateLabel?: string | null }) => {
  const label = post.dateLabel?.trim()
  return label
    ? { long: label, short: label }
    : { long: formatDateLong(post.publishedAt), short: formatDate(post.publishedAt) }
}
