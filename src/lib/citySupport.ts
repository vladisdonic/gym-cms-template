/** Podpora mesta: šablóna `city-support.lead` s tokenmi `{suma}` a `{rok}`. */

const amountFormat = new Intl.NumberFormat('sk-SK', { maximumFractionDigits: 2 })

/** „za finančnú podporu vo výške {suma} € v roku {rok}.“ → „… 258 € v roku 2026.“ (1 500 s medzerou). */
export const supportLead = (template: string, amount: number, year: number): string =>
  template.replaceAll('{suma}', amountFormat.format(amount)).replaceAll('{rok}', String(year))
