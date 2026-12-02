import React from 'react'

/**
 * Thajský dekor — `.thai` (slovo nad nadpisom) alebo `.thai-n` (číslica pri kapitole).
 * Vždy `aria-hidden` a `lang="th"`.
 */
export function Thai({
  numeral,
  className,
  children,
}: {
  numeral?: boolean
  className?: string
  children: string | null | undefined
}) {
  if (!children) return null
  const Tag = numeral ? 'span' : 'p'
  const cls = [numeral ? 'thai-n' : 'thai', className].filter(Boolean).join(' ')
  return (
    <Tag className={cls} lang="th" aria-hidden="true">
      {children}
    </Tag>
  )
}
