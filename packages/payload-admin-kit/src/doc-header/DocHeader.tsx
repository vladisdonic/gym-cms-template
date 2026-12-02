'use client'

import {
  Hamburger,
  Link,
  NavToggler,
  useConfig,
  useDocumentInfo,
  useStepNav,
  useTranslation,
} from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import { Fragment, isValidElement, type ReactNode } from 'react'

import { Icon } from '../graphics/Icon'
import { useInDrawer } from '../shared/hooks'
import { type KitI18n, translate } from '../shared/text'
import { buildCrumbs } from './model'
import type { DocHeaderKitProps } from './types'

/** Text položky drobčekov Payloadu: prvok Reactu ako je, inak preklad (`translate`, ako panel a ⌘K). */
const labelText = (label: unknown, i18n: KitI18n): ReactNode =>
  isValidElement(label) ? label : translate(label, i18n)

/**
 * Jednoriadková hlavička dokumentu: ikona značky,
 * drobčeky „Kolekcia / Názov“ a na mobile tlačidlo bočného panela. Vkladá sa do
 * `beforeDocumentControls`; CSS (`doc-header.css`) ju presunie naľavo od stavu a tlačidiel
 * Payloadu a skryje hlavičku Payloadu (`.app-header`). V zásuvke (vnorený dokument) nič.
 */
export function DocHeader({ kit }: { kit: DocHeaderKitProps }) {
  const inDrawer = useInDrawer()
  const { stepNav } = useStepNav()
  const { globalSlug, docConfig } = useDocumentInfo()
  const { i18n, t } = useTranslation()
  const {
    config: { routes },
  } = useConfig()
  if (inDrawer) return null
  const kitI18n: KitI18n = { language: i18n.language, fallbackLanguage: i18n.fallbackLanguage, t }

  // Global: Payload dá len jeho názov → pred neho skupina z bočného panela (text, priečinok nemá stránku)
  const group = globalSlug
    ? (docConfig?.admin as { group?: unknown } | undefined)?.group
    : undefined
  const items = [
    ...(group ? [{ label: labelText(group, kitI18n) }] : []),
    ...stepNav.map((item) => ({ label: labelText(item.label, kitI18n), url: item.url })),
  ]
  const crumbs = buildCrumbs<ReactNode>(items)
  return (
    <div className="kit-doc-header">
      <NavToggler className="kit-doc-header__menu">
        <Hamburger />
      </NavToggler>
      <nav className="kit-doc-header__crumbs" aria-label={kit.labels.breadcrumbs}>
        <ol>
          <li className="kit-doc-header__home">
            <Link
              href={formatAdminURL({ adminRoute: routes.admin, path: '' })}
              aria-label={kit.labels.home}
            >
              <Icon brand={kit.brand} />
            </Link>
          </li>
          {crumbs.map((crumb, i) => (
            <Fragment key={i}>
              <li className="kit-doc-header__sep" aria-hidden="true">
                /
              </li>
              <li className={crumb.current ? 'kit-doc-header__current' : undefined}>
                {crumb.href ? (
                  <Link href={crumb.href}>{crumb.label}</Link>
                ) : (
                  <span aria-current={crumb.current ? 'page' : undefined}>{crumb.label}</span>
                )}
              </li>
            </Fragment>
          ))}
        </ol>
      </nav>
    </div>
  )
}
