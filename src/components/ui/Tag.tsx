import React from 'react'

/** Štítok `.tag`; `hot` = červený rámik („Štart tu“), `plain` = bez rámika. */
export function Tag({
  hot,
  plain,
  className,
  children,
}: {
  hot?: boolean
  plain?: boolean
  className?: string
  children: React.ReactNode
}) {
  const cls = ['tag', hot && 'hot', plain && 'tag--plain', className].filter(Boolean).join(' ')
  return <span className={cls}>{children}</span>
}
