/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import config from '@payload-config'
import '@payloadcms/next/css'
import type { ServerFunctionClient } from 'payload'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import '@gym-cms/admin-kit/styles.css'
import { Inter, JetBrains_Mono } from 'next/font/google'
import React from 'react'

import { importMap } from './admin/importMap.js'
import './custom.css'

// Písma adminu (admin kit: --font-ui, --font-title = Inter, --font-mono = JetBrains Mono).
// Len v tomto layoute → web ich nenačítava. Iné písmo nadpisov (option titleFont) by sa
// pridalo sem s premennou --font-newsreader / --font-space-grotesk.
const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter', display: 'swap' })
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

type Args = {
  children: React.ReactNode
}

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  })
}

const Layout = ({ children }: Args) => (
  <RootLayout
    config={config}
    htmlProps={{ className: `${inter.variable} ${jetbrainsMono.variable}` }}
    importMap={importMap}
    serverFunction={serverFunction}
  >
    {children}
  </RootLayout>
)

export default Layout
