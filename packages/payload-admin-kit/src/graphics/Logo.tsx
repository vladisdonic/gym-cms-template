import type { AdminKitGraphicsProps } from '../types'
import { initials } from '../shared/text'

/**
 * Značka na prihlásení, obnove hesla a ďalších obrazovkách bez bočného panela
 *: štvorec 36 px s ikonou webu (inak iniciály na akcente) a názov.
 * Server komponent, props prichádzajú cez `serverProps`.
 */
export function Logo({ brand }: AdminKitGraphicsProps) {
  const { icon } = brand
  return (
    <span className="kit-logo">
      {icon ? (
        // eslint-disable-next-line @next/next/no-img-element -- statický súbor z public/, bez optimalizácie
        <img className="kit-logo__mark" src={icon.src} width={36} height={36} alt="" />
      ) : (
        <span className="kit-logo__mark kit-logo__mark--initials" aria-hidden="true">
          {initials(brand.name)}
        </span>
      )}
      <span className="kit-logo__name">{brand.name}</span>
    </span>
  )
}
