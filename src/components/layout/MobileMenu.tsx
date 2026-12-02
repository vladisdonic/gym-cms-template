'use client'

import Link from 'next/link'
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'

import { Btn } from '@/components/ui/Btn'
import { MOBILE_MENU, NAV } from '@/lib/copy'
import { NAV_DESKTOP_MIN } from '@/lib/nav'

import { Logo } from './Logo'

export type MobileMenuItem = { label: string; href: string; current?: 'page' | 'true' }

type Props = {
  items: MobileMenuItem[]
  cta: { label: string; href: string; current: boolean }
  contact: { phone: { display: string; tel: string }; email: string }
}

const DESKTOP = `(min-width: ${NAV_DESKTOP_MIN}px)`
const FOCUSABLE = 'a[href], button:not([disabled])'

/** Trieda na `<html>` zamkne scroll stránky; motion engine na ňu napojí `lenis.stop()`. */
export const SCROLL_LOCK_CLASS = 'is-scroll-locked'

const BurgerIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    aria-hidden="true"
  >
    <path d="M3 7h18M3 12h18M3 17h18" />
  </svg>
)

const CloseIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    aria-hidden="true"
  >
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
)

/**
 * Celoobrazovkové mobilné menu: `--ink`, odkazy v Kanite, mono popisky, CTA `btn-solid` dole.
 * Zatvorenie ✕ / Esc / klik na odkaz, focus trap, zamknutý scroll, focus späť na hamburger.
 */
export function MobileMenu({ items, cta, contact }: Props) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const burgerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  const close = useCallback((returnFocus = true) => {
    restoreFocus.current = returnFocus
    setOpen(false)
  }, [])

  useEffect(() => {
    if (!open) {
      if (restoreFocus.current) burgerRef.current?.focus()
      restoreFocus.current = false
      return
    }
    const root = document.documentElement
    root.classList.add(SCROLL_LOCK_CLASS)
    closeRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
        return
      }
      if (e.key !== 'Tab' || !dialogRef.current) return
      const nodes = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
        e.preventDefault()
        first.focus()
      }
    }
    // Pri zväčšení okna na desktop menu zmizne (CSS) — zavri ho, nech neostane zamknutý scroll.
    const mq = window.matchMedia(DESKTOP)
    const onMq = () => mq.matches && close(false)

    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      root.classList.remove(SCROLL_LOCK_CLASS)
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
    }
  }, [open, close])

  // Klik na odkaz: zavri bez vrátenia focusu (stránka/kotva sa mení).
  const onNavigate = () => close(false)

  return (
    <>
      <button
        ref={burgerRef}
        className="nav-burger"
        type="button"
        aria-label={MOBILE_MENU.open}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(true)}
      >
        <BurgerIcon />
      </button>
      <div
        ref={dialogRef}
        id={id}
        className="mm"
        role="dialog"
        aria-modal="true"
        aria-label={MOBILE_MENU.dialog}
        hidden={!open}
      >
        <div className="mm-top">
          <Link href="/" aria-label={NAV.logoLabel} className="nav-logo" onClick={onNavigate}>
            <Logo width={152} />
          </Link>
          <button
            ref={closeRef}
            className="nav-burger"
            type="button"
            aria-label={MOBILE_MENU.close}
            onClick={() => close()}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="mm-body">
          <p className="m">{MOBILE_MENU.kicker}</p>
          <nav aria-label={NAV.label}>
            <ul className="mm-list">
              {items.map((item, i) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={item.current ? 'is-cur' : undefined}
                    aria-current={item.current}
                    onClick={onNavigate}
                  >
                    <span className="m mm-n" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="d fs-d52">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mm-foot">
            <Btn
              href={cta.href}
              solid
              arrow="→"
              aria-current={cta.current ? 'page' : undefined}
              onClick={onNavigate}
            >
              {cta.label}
            </Btn>
            <div className="mm-contact">
              <p className="m">{MOBILE_MENU.contact}</p>
              <a className="m" href={`tel:${contact.phone.tel}`}>
                {contact.phone.display}
              </a>
              <a className="m" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
