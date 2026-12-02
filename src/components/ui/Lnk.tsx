import Link from 'next/link'
import React from 'react'

type Props = {
  href: string
  /** Mono popis (`.lnk.m`, napr. „Čítať →“); inak text v serife. */
  mono?: boolean
  className?: string
  children: React.ReactNode
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'>

/** Podčiarknutý odkaz `.lnk` (gg.css r. 31). Šípku má text z CMS („Rozvrh tréningov →“). */
export function Lnk({ href, mono, className, children, ...rest }: Props) {
  const cls = ['lnk', mono && 'm', className].filter(Boolean).join(' ')
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  )
}
