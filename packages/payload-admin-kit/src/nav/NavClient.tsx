'use client'

import { Link, useNav, usePreferences } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'

import { initials } from '../shared/text'
import { Kbd } from '../shortcuts/Kbd'
import { isActiveHref, type NavFolder, type NavLink, type NavModel } from './build'
import { FOLDERS_PREFERENCE, type FolderPrefs, isFolderOpen } from './folders'
import { KitIcon } from './icons'
import { COMMAND_OPEN_EVENT, SearchButton } from './SearchButton'
import type { AdminKitNavLabels } from './types'

export { COMMAND_OPEN_EVENT }

/** Šírka, pod ktorou je bočný panel zásuvka (rovnaká hranica ako v Payloade a nav.css). */
const DRAWER_QUERY = '(max-width: 768px)'

type Props = {
  model: NavModel
  counts: Record<string, number>
  labels: AdminKitNavLabels
  brand: { name: string; icon: string | null; domain: string | null }
  /** Pole hľadania (`nav.search`), len keď je v admine paleta príkazov. */
  search: boolean
  account: { name: string | null; email: string; role: string | null } | null
  /** Adresa webu pre „Zobraziť web“ (`nav.siteUrl` / `dashboard.siteUrl`). */
  siteUrl: string | null
  homeHref: string
  accountHref: string
  logoutHref: string
  /** Zapamätané otvorenie priečinkov (preferences `kit-nav-folders`, čítané na serveri). */
  folderPrefs?: FolderPrefs
}

function Count({ value }: { value: number | undefined }) {
  if (value === undefined) return null
  return <span className="kit-nav__count">{value}</span>
}

function Item({
  link,
  pathname,
  count,
  sub = false,
}: {
  link: NavLink
  pathname: string
  count?: number
  /** Položka v priečinku: bez ikony, s linkou vľavo. */
  sub?: boolean
}) {
  const active = isActiveHref(pathname, link.href)
  const base = sub ? 'kit-nav__item kit-nav__item--sub' : 'kit-nav__item'
  return (
    <Link
      className={active ? `${base} kit-nav__item--active` : base}
      href={link.href}
      id={link.type === 'globals' ? `nav-global-${link.slug}` : `nav-${link.slug}`}
      prefetch={false}
      aria-current={active ? 'page' : undefined}
    >
      {!sub && <KitIcon name={link.icon} />}
      <span className="kit-nav__text">{link.label}</span>
      {link.countable && <Count value={count} />}
    </Link>
  )
}

function Folder({
  folder,
  pathname,
  counts,
  saved,
  onToggle,
}: {
  folder: NavFolder
  pathname: string
  counts: Record<string, number>
  saved?: boolean
  onToggle: (label: string, open: boolean) => void
}) {
  const hasActive = folder.items.some((link) => isActiveHref(pathname, link.href))
  // Klik v tejto návšteve; príchod na stránku z priečinka ho zruší (priečinok sa otvorí)
  const [local, setLocal] = useState<boolean | undefined>(undefined)
  const [wasActive, setWasActive] = useState(hasActive)
  if (hasActive !== wasActive) {
    setWasActive(hasActive)
    if (hasActive) setLocal(undefined)
  }
  const open = isFolderOpen({ local, saved, defaultOpen: Boolean(folder.open), hasActive })
  return (
    <details className="kit-nav__folder" open={open}>
      <summary
        className="kit-nav__item kit-nav__item--folder"
        onClick={(event) => {
          event.preventDefault()
          setLocal(!open)
          onToggle(folder.label, !open)
        }}
      >
        <KitIcon name={folder.icon} />
        <span className="kit-nav__text">{folder.label}</span>
        <KitIcon name="chevron" className="kit-nav__chev" />
      </summary>
      <div className="kit-nav__sub">
        {folder.items.map((link) => (
          <Item key={link.slug} link={link} pathname={pathname} count={counts[link.slug]} sub />
        ))}
      </div>
    </details>
  )
}

/** Používateľ v pätičke: meno, rola (alebo e-mail) a menu „⋯“ s účtom a odhlásením. */
function Account({
  account,
  labels,
  pathname,
  accountHref,
  logoutHref,
}: {
  account: NonNullable<Props['account']>
  labels: AdminKitNavLabels
  pathname: string
  accountHref: string
  logoutHref: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const name = account.name ?? account.email
  const meta = account.role ?? (account.name ? account.email : null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  return (
    <div className="kit-nav__user" ref={rootRef}>
      <span className="kit-nav__avatar" aria-hidden="true">
        {initials(name)}
      </span>
      <span className="kit-nav__who">
        <span className="kit-nav__who-name">{name}</span>
        {meta && <span className="kit-nav__who-meta">{meta}</span>}
      </span>
      <button
        ref={buttonRef}
        type="button"
        className="kit-nav__more"
        aria-label={labels.accountMenu}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <KitIcon name="dots" />
      </button>
      {open && (
        <div className="kit-nav__menu" id={menuId}>
          <Link
            className="kit-nav__menu-item"
            href={accountHref}
            prefetch={false}
            aria-current={isActiveHref(pathname, accountHref) ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            <KitIcon name="user" />
            {labels.account}
          </Link>
          <Link
            className="kit-nav__menu-item"
            href={logoutHref}
            prefetch={false}
            onClick={() => setOpen(false)}
          >
            <KitIcon name="logout" />
            {labels.logout}
          </Link>
        </div>
      )}
    </div>
  )
}

/**
 * Na mobile je panel zásuvka: klik mimo nej alebo `Esc` ju zatvorí (Payload ju zatvára len
 * tlačidlom a pri zmene stránky).
 */
function useDrawerDismiss() {
  const { navOpen, setNavOpen } = useNav()
  useEffect(() => {
    if (!navOpen || !window.matchMedia(DRAWER_QUERY).matches) return
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Element | null
      if (target?.closest('.nav, .nav-toggler, .kit-cmd')) return
      setNavOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.kit-cmd[open]')) setNavOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [navOpen, setNavOpen])
}

export function NavClient({
  model,
  counts,
  labels,
  brand,
  search,
  account,
  siteUrl,
  homeHref,
  accountHref,
  logoutHref,
  folderPrefs = {},
}: Props) {
  const pathname = usePathname()
  const { setPreference } = usePreferences()
  const [prefs, setPrefs] = useState<FolderPrefs>(folderPrefs)
  const toggleFolder = (label: string, open: boolean) => {
    const next = { ...prefs, [label]: open }
    setPrefs(next)
    void setPreference(FOLDERS_PREFERENCE, next)
  }
  const homeActive = pathname === homeHref || pathname === `${homeHref}/`
  useDrawerDismiss()

  return (
    <nav className="nav__wrap kit-nav" aria-label={labels.navigation}>
      <div className="kit-nav__top">
        <div className="kit-nav__brand">
          {brand.icon ? (
            // eslint-disable-next-line @next/next/no-img-element -- statický súbor z public/, bez optimalizácie
            <img className="kit-nav__logo" src={brand.icon} width={30} height={30} alt="" />
          ) : (
            <span className="kit-nav__logo kit-nav__logo--initial" aria-hidden="true">
              {initials(brand.name)}
            </span>
          )}
          <span className="kit-nav__brand-text">
            <span className="kit-nav__brand-name">{brand.name}</span>
            {brand.domain && <span className="kit-nav__brand-domain">{brand.domain}</span>}
          </span>
        </div>

        {search && (
          <SearchButton className="kit-nav__search">
            <KitIcon name="search" />
            <span className="kit-nav__text">{labels.search}</span>
            <Kbd keys="mod+k" className="kit-nav__kbd" />
          </SearchButton>
        )}
      </div>

      <div className="kit-nav__section">
        <Link
          className={homeActive ? 'kit-nav__item kit-nav__item--active' : 'kit-nav__item'}
          href={homeHref}
          prefetch={false}
          aria-current={homeActive ? 'page' : undefined}
        >
          <KitIcon name="home" />
          <span className="kit-nav__text">{labels.home}</span>
        </Link>
      </div>

      {model.sections.map((section, i) => (
        <div className="kit-nav__section" key={section.label ?? `section-${i}`}>
          {section.label && <div className="kit-nav__label">{section.label}</div>}
          {section.items.map((item) =>
            item.kind === 'folder' ? (
              <Folder
                key={`folder-${item.label}`}
                folder={item}
                pathname={pathname}
                counts={counts}
                saved={prefs[item.label]}
                onToggle={toggleFolder}
              />
            ) : (
              <Item key={item.slug} link={item} pathname={pathname} count={counts[item.slug]} />
            ),
          )}
        </div>
      ))}

      <div className="kit-nav__foot">
        {model.footer.length > 0 && (
          <div className="kit-nav__section">
            {model.footer.map((link) => (
              <Item key={link.slug} link={link} pathname={pathname} count={counts[link.slug]} />
            ))}
          </div>
        )}
        {siteUrl && (
          <a className="kit-nav__site" href={siteUrl} target="_blank" rel="noreferrer">
            <KitIcon name="external" />
            <span className="kit-nav__text">{labels.site}</span>
          </a>
        )}
        {account && (
          <Account
            account={account}
            labels={labels}
            pathname={pathname}
            accountHref={accountHref}
            logoutHref={logoutHref}
          />
        )}
      </div>
    </nav>
  )
}
