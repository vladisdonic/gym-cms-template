import type { AdminKitGraphicsProps } from '../types'

/** Ikona v navigácii (drobčeky, odkaz na prehľad). Bez obrázka iniciála názvu. */
export function Icon({ brand }: Pick<AdminKitGraphicsProps, 'brand'>) {
  const { icon } = brand

  if (!icon) {
    return (
      <span className="kit-icon kit-icon--initial" aria-label={brand.name} role="img">
        {brand.name.trim().charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- statický súbor z public/, bez optimalizácie
    <img className="kit-icon" src={icon.src} width={18} height={18} alt={icon.alt ?? brand.name} />
  )
}
