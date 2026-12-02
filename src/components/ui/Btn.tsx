import Link from 'next/link'
import React from 'react'

import { type Anim, animAttr } from './anim'

type Common = {
  /** `.btn-solid` — plná červená. */
  solid?: boolean
  /** Šípka za textom v `aria-hidden` spane (texty tlačidiel v CMS sú bez šípky). */
  arrow?: '→' | '↓'
  anim?: Anim
  className?: string
  children: React.ReactNode
}

type AsLink = Common & {
  href: string
  'aria-current'?: 'page' | 'true'
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'>

type AsButton = Common & { href?: undefined } & Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'className' | 'children'
  >

/** `.btn` / `.btn-solid` (gg.css r. 26–30). S `href` je to odkaz, inak `<button type="button">`. */
export function Btn(props: AsLink | AsButton) {
  const { solid, arrow, anim, className, children, ...rest } = props
  const cls = ['btn', solid && 'btn-solid', className].filter(Boolean).join(' ')
  const content = (
    <>
      {children}
      {arrow && (
        <span aria-hidden="true" className={arrow === '↓' ? 'arr arr--down' : 'arr'}>
          {arrow}
        </span>
      )}
    </>
  )
  if (rest.href !== undefined) {
    const { href, ...a } = rest as AsLink
    return (
      <Link href={href} className={cls} {...animAttr(anim)} {...a}>
        {content}
      </Link>
    )
  }
  const { type = 'button', ...b } = rest as Omit<AsButton, keyof Common>
  return (
    <button type={type} className={cls} {...animAttr(anim)} {...b}>
      {content}
    </button>
  )
}
