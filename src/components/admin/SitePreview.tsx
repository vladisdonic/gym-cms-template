'use client'

import { useFormFields } from '@payloadcms/ui'
import { RecordPreview } from '@gym-cms/admin-kit/client'

import { ADMIN, FOOTER, NAV } from '@/lib/copy'

type Part = 'header' | 'footer'

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/** Hodnota poľa z formulára Nastavení webu (aktualizuje sa pri písaní, pred uložením). */
const useValue = (path: string): string => useFormFields(([fields]) => text(fields[path]?.value))

function Brand({ small }: { small?: boolean }) {
  return (
    <span className={small ? 'kit-site__brand kit-site__brand--small' : 'kit-site__brand'}>
      <span className="kit-site__mark" aria-hidden="true" />
      {ADMIN.brandName}
    </span>
  )
}

function Header() {
  const cta = useValue('navCtaLabel')
  return (
    <>
      <div className="kit-site__bar">
        <Brand />
        <span className="kit-site__spacer" />
        {NAV.items.map((item) => (
          <span key={item.label} className="kit-site__link">
            {item.label}
          </span>
        ))}
        {cta && <span className="kit-site__cta">{cta}</span>}
      </div>
      <div className="kit-site__phone">
        <div className="kit-site__phone-head">
          <Brand small />
          <span className="kit-site__burger" aria-hidden="true">
            <span />
            <span />
          </span>
        </div>
        <div className="kit-site__menu">
          {NAV.items.map((item) => (
            <span key={item.label} className="kit-site__menu-item">
              {item.label}
            </span>
          ))}
          {cta && <span className="kit-site__cta kit-site__cta--block">{cta}</span>}
        </div>
      </div>
    </>
  )
}

function Footer() {
  const social = [
    { label: FOOTER.social.instagram, href: useValue('social.instagram') },
    { label: FOOTER.social.facebook, href: useValue('social.facebook') },
    { label: FOOTER.social.youtube, href: useValue('social.youtube') },
  ].filter((link) => link.href)
  const training = [
    ...FOOTER.training.links.map((link) => ({ label: link.label, href: '/' })),
    { label: FOOTER.training.kempy, href: useValue('links.kempy') },
    { label: FOOTER.training.dane, href: useValue('links.dane') },
  ].filter((link) => link.href)
  const copyright = useValue('footer.copyright')
  const support = useValue('footer.supportLinkLabel')

  return (
    <div className="kit-site__bar kit-site__bar--footer">
      <div className="kit-site__cols">
        {[
          { title: FOOTER.training.title, links: training },
          { title: FOOTER.social.title, links: social },
        ].map((col) => (
          <div key={col.title} className="kit-site__col">
            <span className="kit-site__col-title">{col.title}</span>
            {col.links.map((link) => (
              <span key={link.label} className="kit-site__link">
                {link.label}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="kit-site__foot">
        {copyright && <span>{copyright}</span>}
        {support && <span className="kit-site__underline">{support}</span>}
      </div>
    </div>
  )
}

/**
 * Mini náhľad hlavičky a pätičky webu v Nastaveniach webu.
 * Ukazuje rozloženie webu s textami z formulára; menu je pevné v kóde (`NAV`), meniť sa dajú
 * texty tlačidla, pätičky a odkazy.
 */
export function SitePreview({ part }: { part: Part }) {
  return (
    <RecordPreview>
      {part === 'header' ? (
        <>
          <Header />
          <Footer />
        </>
      ) : (
        <Footer />
      )}
    </RecordPreview>
  )
}
