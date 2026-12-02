import { Analytics } from '@vercel/analytics/next'
import React from 'react'

import { MotionProvider } from '@/components/motion/MotionProvider'
import { DOW_SCRIPT } from '@/lib/timetable'
import { CASLON_PRELOAD, fontVariables } from '@/styles/fonts'
// Poradie je dôležité: ui.css (.d) pred type.css, aby veľkostné triedy mohli meniť line-height;
// komponentové štýly až za base vrstvou.
import '@/styles/tokens.css'
import '@/styles/fonts.css'
import '@/styles/base.css'
import '@/styles/ui.css'
import '@/styles/type.css'
import '@/styles/layout.css'
import '@/styles/components.css'
import '@/styles/motion.css'

/**
 * `<html>` webu: fonty, globálne štýly, `.gg` a MotionProvider. Používa ho frontend
 * layout aj `app/global-not-found.tsx` (ten obchádza layouty, SEO), aby 404 vyzerala rovnako.
 */
export function SiteShell({
  head,
  children,
}: {
  head?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    // suppressHydrationWarning: DOW_SCRIPT pridá <html data-dow> ešte pred hydratáciou (7.1).
    <html lang="sk" className={fontVariables} suppressHydrationWarning>
      {/* App Router root layout (pravidlo pozná len súbory v app/, `next/head` je Pages Router). */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: DOW_SCRIPT }} />
        {CASLON_PRELOAD.map((href) => (
          <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="" />
        ))}
        {head}
      </head>
      <body>
        <div className="gg">
          <MotionProvider>{children}</MotionProvider>
        </div>
        {/* Vercel Web Analytics bez cookies. Mimo Vercelu (lokálne, CI) sa skript nevkladá. */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  )
}
